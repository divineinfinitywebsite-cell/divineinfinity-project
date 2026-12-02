import { apiFetch } from '../services/api';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (resp: any) => void) => void;
    };
  }
}

export function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export interface RazorpayCheckoutParams {
  courseId?: string;
  amount: number;
  title: string;
  description?: string;
  studentName?: string;
  studentEmail?: string;
  studentPhone?: string;
  onSuccess: (result: { orderId: string; paymentId: string; simulated: boolean }) => void;
  onFailure?: (message: string) => void;
}

export async function openRazorpayCheckout(params: RazorpayCheckoutParams): Promise<void> {
  const {
    courseId,
    amount,
    title,
    description = 'Diviine Infinity Academy',
    studentName = 'Student',
    studentEmail = '',
    studentPhone = '',
    onSuccess,
    onFailure,
  } = params;

  try {
    const orderRes = await apiFetch<{
      order: { id: string; gatewayOrderId: string };
      gatewayPayload: {
        id: string;
        amount: number;
        currency: string;
        keyId: string;
        isLiveRazorpay: boolean;
      };
    }>('/payments/create-order', {
      method: 'POST',
      body: JSON.stringify({
        courseId,
        amount,
        currency: 'INR',
        title,
        gateway: 'razorpay',
      }),
    });

    const { order, gatewayPayload } = orderRes;

    // If real Razorpay Test Keys (rzp_test_...) are configured on the server, open Razorpay Checkout
    if (gatewayPayload.isLiveRazorpay) {
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        onFailure?.('Unable to load Razorpay Checkout script.');
        return;
      }

      const rzp = new window.Razorpay({
        key: (import.meta as any).env?.VITE_RAZORPAY_KEY_ID || gatewayPayload.keyId,
        amount: gatewayPayload.amount,
        currency: gatewayPayload.currency,
        name: 'Diviine Infinity',
        description: `${title} — ${description}`,
        order_id: gatewayPayload.id,
        prefill: {
          name: studentName,
          email: studentEmail,
          contact: studentPhone,
        },
        theme: {
          color: '#7a5aa6',
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await apiFetch('/payments/verify', {
              method: 'POST',
              body: JSON.stringify({
                orderId: order.id,
                gatewayOrderId: response.razorpay_order_id,
                gatewayPaymentId: response.razorpay_payment_id,
                gatewaySignature: response.razorpay_signature,
              }),
            });
            onSuccess({
              orderId: order.id,
              paymentId: response.razorpay_payment_id,
              simulated: false,
            });
          } catch (err: any) {
            onFailure?.(err?.message || 'Payment signature verification failed.');
          }
        },
        modal: {
          ondismiss: () => {
            onFailure?.('Payment window closed.');
          },
        },
      });

      rzp.on('payment.failed', (resp: any) => {
        onFailure?.(resp?.error?.description || 'Payment failed in Razorpay.');
      });

      rzp.open();
      return;
    }

    // Fallback when server/.env still has placeholder rzp_test_mock_key
    const mockPaymentId = `pay_test_${Date.now()}`;
    await apiFetch('/payments/verify', {
      method: 'POST',
      body: JSON.stringify({
        orderId: order.id,
        gatewayOrderId: gatewayPayload.id,
        gatewayPaymentId: mockPaymentId,
      }),
    });
    onSuccess({
      orderId: order.id,
      paymentId: mockPaymentId,
      simulated: true,
    });
  } catch (err: any) {
    onFailure?.(err?.message || 'Could not initiate Razorpay checkout.');
  }
}
