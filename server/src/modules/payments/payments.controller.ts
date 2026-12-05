import type { Request, Response } from 'express';
import { PaymentsService } from './payments.service';
import { PaymentGatewayError } from '../../integrations/payment.integration';

export class PaymentsController {
  static async createOrder(req: Request, res: Response): Promise<void> {
    try {
      const studentId = req.user!.id;
      const { courseId, gateway, amount, currency, title } = req.body;
      const result = await PaymentsService.createOrder(studentId, courseId, gateway, {
        amount,
        currency,
        title,
      });
      res.status(201).json({ success: true, data: result });
    } catch (err: any) {
      const status = err instanceof PaymentGatewayError ? err.statusCode : 400;
      res.status(status).json({ success: false, error: err.message });
    }
  }

  static async verifyPayment(req: Request, res: Response): Promise<void> {
    try {
      const { orderId, gatewayOrderId, gatewayPaymentId, gatewaySignature } = req.body;
      if (!orderId || !gatewayOrderId || !gatewayPaymentId) {
        res.status(400).json({
          success: false,
          error: 'orderId, gatewayOrderId, and gatewayPaymentId are required.',
        });
        return;
      }
      const order = await PaymentsService.verifyAndCompletePayment(
        orderId,
        gatewayOrderId,
        gatewayPaymentId,
        gatewaySignature
      );
      res.status(200).json({ success: true, data: order, message: 'Payment confirmed & unlocked' });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message });
    }
  }

  static async getMyOrders(req: Request, res: Response): Promise<void> {
    try {
      const studentId = req.user!.id;
      const orders = await PaymentsService.getStudentOrders(studentId);
      res.status(200).json({ success: true, data: orders });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  static async getAllOrders(_req: Request, res: Response): Promise<void> {
    try {
      const orders = await PaymentsService.getAllOrders();
      res.status(200).json({ success: true, data: orders });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  }

  static async updateOrderStatus(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body as {
        status?: 'paid' | 'pending' | 'failed' | 'refund_initiated' | 'refunded';
      };
      if (!status || !['paid', 'pending', 'failed', 'refund_initiated', 'refunded'].includes(status)) {
        res.status(400).json({ success: false, error: 'Valid status is required.' });
        return;
      }
      const updated = await PaymentsService.updateOrderStatus(id as string, status);
      res.status(200).json({ success: true, data: updated });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message });
    }
  }

  static async razorpayWebhook(req: Request, res: Response): Promise<void> {
    try {
      const event = String(req.body?.event || '');
      const paymentId =
        req.body?.payload?.refund?.entity?.payment_id ||
        req.body?.payload?.payment?.entity?.id;
      const result = await PaymentsService.handleRazorpayWebhook(event, paymentId);
      res.status(200).json({ success: true, data: result });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message });
    }
  }
}
