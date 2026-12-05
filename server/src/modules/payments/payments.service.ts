import { prisma } from '../../config/prisma';
import { db } from '../../config/db.config';
import { PaymentIntegration } from '../../integrations/payment.integration';
import { EnrollmentsService } from '../enrollments/enrollments.service';
import type { Order, PaymentGateway } from '@divine/types';

export class PaymentsService {
  static async createOrder(
    studentId: string,
    courseId?: string,
    gateway: PaymentGateway = 'razorpay',
    custom?: { amount?: number; currency?: string; title?: string }
  ) {
    const dbCourse = courseId
      ? await prisma.course.findUnique({ where: { id: courseId } }).catch(() => null)
      : null;
    const memCourse = !dbCourse && courseId ? db.courses.get(courseId) : undefined;
    const course = dbCourse || memCourse;

    const amount = course ? course.price : custom?.amount;
    const currency = (course && 'currency' in course ? course.currency : undefined) || custom?.currency || 'INR';
    const title = course ? course.title : custom?.title || 'Consultation';

    if (!amount || amount <= 0) {
      throw new Error(courseId ? 'Course not found' : 'Valid payment amount is required');
    }

    const orderId = `ord-${Date.now()}`;
    const gatewayOrder = await PaymentIntegration.createOrder(amount, currency, orderId);

    await prisma.order.create({
      data: {
        id: orderId,
        userId: studentId,
        courseId: dbCourse ? dbCourse.id : null,
        title,
        amount,
        status: 'pending',
        razorpayOrderId: gatewayOrder.id,
      },
    });

    const order: Order = {
      id: orderId,
      studentId,
      courseId: courseId || 'consultation',
      amount,
      currency,
      status: 'pending',
      gateway,
      gatewayOrderId: gatewayOrder.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    return {
      order,
      gatewayPayload: gatewayOrder,
    };
  }

  static async verifyAndCompletePayment(
    orderId: string,
    gatewayOrderId: string,
    gatewayPaymentId: string,
    gatewaySignature?: string
  ) {
    const existing = await prisma.order.findUnique({ where: { id: orderId } });
    if (!existing) throw new Error('Order not found');

    const isValid = PaymentIntegration.verifySignature(
      gatewayOrderId,
      gatewayPaymentId,
      gatewaySignature
    );
    if (!isValid) {
      await prisma.order.update({
        where: { id: orderId },
        data: { status: 'failed' },
      });
      throw new Error('Payment verification signature mismatch');
    }

    const totalOrders = await prisma.order.count({ where: { status: 'paid' } });
    const invoiceNo = existing.invoiceNo || `INV-${2001 + totalOrders}`;
    const orderUser = await prisma.user.findUnique({
      where: { id: existing.userId },
      select: { fullName: true, email: true, city: true },
    });
    const orderCourse = existing.courseId
      ? await prisma.course.findUnique({ where: { id: existing.courseId }, select: { title: true } })
      : null;
    const paidAt = new Date();
    const invoiceSnapshot = (existing as any).invoiceSnapshot || {
      invoiceNo,
      dateFormatted: paidAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
      billedToName: orderUser?.fullName || 'Student',
      billedToEmail: orderUser?.email || '—',
      billedToAddress: orderUser?.city || 'India',
      paymentMethod: 'Razorpay',
      paymentId: gatewayPaymentId || invoiceNo,
      placeOfSupply: 'Karnataka',
      forTitle: existing.title || orderCourse?.title || 'Course Enrolment',
      forSubtitle: existing.courseId ? 'Online course, 1 year access' : 'Consultation',
      sacCode: '999293',
      amount: existing.amount,
      paidAt: paidAt.toISOString(),
    };

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: 'paid',
        razorpayPaymentId: gatewayPaymentId,
        invoiceNo,
        paymentMethod: 'Razorpay',
        invoiceSnapshot,
      } as any,
    });

    if (existing.courseId) {
      try {
        const oneYearFromNow = new Date(Date.now() + 365 * 86400000);
        await prisma.enrollment.upsert({
          where: { userId_courseId: { userId: existing.userId, courseId: existing.courseId } },
          update: { expiresAt: oneYearFromNow },
          create: {
            userId: existing.userId,
            courseId: existing.courseId,
            expiresAt: oneYearFromNow,
          },
        });
      } catch {
        EnrollmentsService.enrollStudent(existing.userId, existing.courseId);
      }
    }

    return updated;
  }

  static async getStudentOrders(studentId: string) {
    return prisma.order.findMany({
      where: { userId: studentId },
      include: {
        course: { select: { id: true, title: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async getAllOrders() {
    const orders = await prisma.order.findMany({
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        course: { select: { id: true, title: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return orders.map((o) => ({
      id: o.id,
      studentId: o.userId,
      courseId: o.courseId,
      title: o.title || o.course?.title || 'Consultation',
      courseTitle: o.title || o.course?.title || 'Consultation',
      studentName: o.user?.fullName || 'Unknown Student',
      studentEmail: o.user?.email || 'unknown',
      amount: o.amount,
      currency: 'INR',
      status: o.status === 'paid' ? 'completed' : o.status,
      gateway: 'razorpay',
      gatewayOrderId: o.razorpayOrderId,
      gatewayPaymentId: o.razorpayPaymentId,
      invoiceNo: o.invoiceNo,
      paymentMethod: o.paymentMethod || 'Razorpay',
      invoiceSnapshot: (o as any).invoiceSnapshot || null,
      createdAt: o.createdAt.toISOString(),
    }));
  }

  static async updateOrderStatus(
    orderId: string,
    status: 'paid' | 'pending' | 'failed' | 'refund_initiated' | 'refunded'
  ) {
    return prisma.order.update({
      where: { id: orderId },
      data: { status },
    });
  }

  static async handleRazorpayWebhook(event: string, paymentId?: string) {
    if (!paymentId) return { handled: false };
    if (event === 'refund.processed' || event === 'refund.created') {
      const nextStatus = event === 'refund.processed' ? 'refunded' : 'refund_initiated';
      await prisma.order.updateMany({
        where: { razorpayPaymentId: paymentId },
        data: { status: nextStatus },
      });
      await prisma.consultation.updateMany({
        where: { receiptId: paymentId },
        data: { paymentStatus: nextStatus },
      });
      return { handled: true, status: nextStatus };
    }
    if (event === 'payment.failed') {
      await prisma.order.updateMany({
        where: { razorpayPaymentId: paymentId },
        data: { status: 'failed' },
      });
      return { handled: true, status: 'failed' };
    }
    return { handled: false };
  }
}
