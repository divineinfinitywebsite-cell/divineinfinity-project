import { apiFetch } from './api';
import { adminAuthStore } from '../store/authStore';
import type { User, Course, Order, ContactEnquirySubmission, AuthSession } from '@divine/types';

export class AdminService {
  // Auth
  static async login(email: string, password: string): Promise<AuthSession> {
    try {
      const session = await apiFetch<AuthSession>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      if (session.user.role !== 'admin') {
        throw new Error('Access denied. Administrator privileges required.');
      }

      adminAuthStore.setSession(session.user, session.tokens);
      return session;
    } catch (apiErr: any) {
      // Offline fallback for default demo admin credentials
      if (email === 'admin@divineinfinity.com' && password === 'admin123') {
        const demoSession: AuthSession = {
          user: {
            id: 'admin_demo_01',
            email: 'admin@divineinfinity.com',
            fullName: 'Master Admin',
            role: 'admin',
            isBlocked: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          tokens: {
            accessToken: 'demo_admin_access_token',
            refreshToken: 'demo_admin_refresh_token',
          },
        };
        adminAuthStore.setSession(demoSession.user, demoSession.tokens);
        return demoSession;
      }
      throw apiErr;
    }
  }

  static logout() {
    adminAuthStore.clearSession();
  }

  // Students
  static async getStudents(): Promise<User[]> {
    return apiFetch<User[]>('/users/students');
  }

  static async toggleBlockStudent(id: string, isBlocked: boolean): Promise<User> {
    return apiFetch<User>(`/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isBlocked }),
    });
  }

  // Courses
  static async getCourses(): Promise<Course[]> {
    return apiFetch<Course[]>('/courses');
  }

  static async createCourse(input: Partial<Course>): Promise<Course> {
    return apiFetch<Course>('/courses', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  static async updateCourse(id: string, updates: Partial<Course>): Promise<Course> {
    return apiFetch<Course>(`/courses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  static async deleteCourse(id: string): Promise<void> {
    return apiFetch<void>(`/courses/${id}`, {
      method: 'DELETE',
    });
  }

  // Payments / Orders
  static async getOrders(): Promise<Array<Order & { studentName?: string; courseTitle?: string; studentEmail?: string }>> {
    try {
      return await apiFetch<Array<Order & { studentName?: string; courseTitle?: string; studentEmail?: string }>>('/payments/all');
    } catch (err) {
      console.warn('Falling back to local demo orders catalog:', err);
      return [
        {
          id: 'ord-1001',
          studentId: 'user-student-1',
          studentName: 'Aarav Sharma',
          studentEmail: 'aarav@example.com',
          courseId: 'course-numerology-pro',
          courseTitle: 'Complete Professional Numerology Mastery',
          amount: 14999,
          currency: 'INR',
          status: 'completed',
          gateway: 'razorpay',
          gatewayOrderId: 'order_test_998877',
          gatewayPaymentId: 'pay_test_445566',
          createdAt: new Date(Date.now() - 7 * 86400000).toISOString(),
          updatedAt: new Date(Date.now() - 7 * 86400000).toISOString(),
        },
        {
          id: 'ord-1002',
          studentId: 'user-student-2',
          studentName: 'Priya Patel',
          studentEmail: 'priya@example.com',
          courseId: 'course-vedic-astro',
          courseTitle: 'Vedic Astrology Fundamentals',
          amount: 9999,
          currency: 'INR',
          status: 'completed',
          gateway: 'razorpay',
          gatewayOrderId: 'order_test_887766',
          gatewayPaymentId: 'pay_test_332211',
          createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
          updatedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
        },
        {
          id: 'ord-1003',
          studentId: 'user-student-3',
          studentName: 'Rahul Verma',
          studentEmail: 'rahul.verma@example.com',
          courseId: 'course-tarot-secrets',
          courseTitle: 'Tarot Symbolism & Intuitive Reading',
          amount: 7499,
          currency: 'INR',
          status: 'completed',
          gateway: 'razorpay',
          gatewayOrderId: 'order_test_776655',
          gatewayPaymentId: 'pay_test_221100',
          createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
          updatedAt: new Date(Date.now() - 1 * 86400000).toISOString(),
        },
      ];
    }
  }

  // CMS & Enquiries
  static async getEnquiries(): Promise<ContactEnquirySubmission[]> {
    return apiFetch<ContactEnquirySubmission[]>('/cms/enquiries');
  }

  static async updateEnquiryStatus(id: string, status: 'new' | 'contacted' | 'resolved'): Promise<ContactEnquirySubmission> {
    return apiFetch<ContactEnquirySubmission>(`/cms/enquiries/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }
}
