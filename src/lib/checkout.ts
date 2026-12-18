import type { OrderConfirmation } from '../types';
import { api } from './api';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

interface Payment {
  keyId: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  token: string;
}

interface RazorpayResult {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

const loadRazorpay = () =>
  new Promise<void>((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error('Payment window load nahi hua. Internet check karke dobara try karo.'));
    };
    document.body.appendChild(script);
  });

async function verify(order: OrderConfirmation, token: string, result: RazorpayResult): Promise<OrderConfirmation> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return (await api<{ order: OrderConfirmation }>('/api/verify-payment', { order, token, ...result })).order;
    } catch {
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  return { ...order, paymentStatus: 'verifying', paymentId: result.razorpay_payment_id };
}

export async function placeOrder(request: unknown): Promise<OrderConfirmation> {
  const { order, payment } = await api<{ order: OrderConfirmation; payment?: Payment }>('/api/checkout', request);
  if (!payment) return order;
  await loadRazorpay();
  return new Promise((resolve, reject) => {
    new window.Razorpay!({
      key: payment.keyId,
      order_id: payment.razorpayOrderId,
      amount: payment.amount,
      currency: payment.currency,
      name: 'Bivaay Studio',
      description: order.orderId,
      image: `${window.location.origin}/images/logo.jpg`,
      prefill: { name: order.customerName, email: order.email, contact: order.phone },
      theme: { color: '#17464A' },
      handler: (result: RazorpayResult) => resolve(verify(order, payment.token, result)),
      modal: { ondismiss: () => reject(new Error('Payment cancel ho gaya. Cart safe hai, jab chaho dobara try karo.')) },
    }).open();
  });
}
