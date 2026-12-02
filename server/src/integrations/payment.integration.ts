import Razorpay from 'razorpay';
import crypto from 'crypto';
import { ENV } from '../config/env.config';

export interface RazorpayOrderResult {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  keyId: string;
  isLiveRazorpay: boolean;
}

export class PaymentGatewayError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = 'PaymentGatewayError';
  }
}

export class PaymentIntegration {
  static hasRealTestKeys(): boolean {
    return (
      Boolean(ENV.RAZORPAY_KEY_ID) &&
      Boolean(ENV.RAZORPAY_KEY_SECRET) &&
      ENV.RAZORPAY_KEY_ID !== 'rzp_test_mock_key' &&
      ENV.RAZORPAY_KEY_SECRET !== 'rzp_test_mock_secret'
    );
  }

  static async createOrder(
    amount: number,
    currency = 'INR',
    receiptId: string
  ): Promise<RazorpayOrderResult> {
    const amountPaise = Math.round(amount * 100);
    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
      throw new PaymentGatewayError(400, 'Minimum order amount is 100 paise (₹1.00).');
    }

    if (this.hasRealTestKeys()) {
      try {
        const client = new Razorpay({
          key_id: ENV.RAZORPAY_KEY_ID,
          key_secret: ENV.RAZORPAY_KEY_SECRET,
        });

        const rzpOrder = await client.orders.create({
          amount: amountPaise,
          currency,
          receipt: receiptId,
        });

        return {
          id: rzpOrder.id,
          amount: Number(rzpOrder.amount),
          currency: rzpOrder.currency,
          receipt: rzpOrder.receipt || receiptId,
          keyId: ENV.RAZORPAY_KEY_ID,
          isLiveRazorpay: true,
        };
      } catch (err: any) {
        const rzpStatus = err?.statusCode || err?.error?.statusCode;
        const msg =
          err?.error?.description || err?.message || 'Razorpay order creation failed';
        if (rzpStatus === 401) {
          throw new PaymentGatewayError(401, `Razorpay authentication failed: ${msg}`);
        }
        throw new PaymentGatewayError(500, `Razorpay API error: ${msg}`);
      }
    }

    // Fallback when Razorpay keys are not configured in server/.env
    return {
      id: `order_rzp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      amount: amountPaise,
      currency,
      receipt: receiptId,
      keyId: ENV.RAZORPAY_KEY_ID,
      isLiveRazorpay: false,
    };
  }

  static verifySignature(orderId: string, paymentId: string, signature?: string): boolean {
    if (!this.hasRealTestKeys() && !signature) {
      return true;
    }
    if (!orderId || !paymentId || !signature) {
      return false;
    }
    const expected = crypto
      .createHmac('sha256', ENV.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');
    return expected === signature;
  }
}
