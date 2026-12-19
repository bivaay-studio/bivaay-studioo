import type { OrderConfirmation } from '../types';
import { api } from './api';

interface RazorpayFailure {
  error?: { description?: string };
}

interface RazorpayHandle {
  open: () => void;
  on: (event: 'payment.failed', handler: (response: RazorpayFailure) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayHandle;
  }
}

interface Payment {
  keyId: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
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

async function verify(order: OrderConfirmation, result: RazorpayResult): Promise<OrderConfirmation> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return (await api<{ order: OrderConfirmation }>('/api/verify-payment', result)).order;
    } catch {
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  // Paid, but we could not confirm it from here. The server hears about it from Razorpay by itself.
  return { ...order, paymentStatus: 'verifying', paymentId: result.razorpay_payment_id };
}

/**
 * The last order that was opened for payment but not paid. If the customer cancelled or a payment failed and they press
 * pay again with the same cart and details, the SAME Razorpay order is reopened, so retries never pile up extra
 * orders, and Razorpay itself refuses a second payment on an order that is already paid.
 */
let open: { key: string; order: OrderConfirmation; payment: Payment } | null = null;

export async function placeOrder(request: unknown): Promise<OrderConfirmation> {
  const key = JSON.stringify(request);
  if (open?.key !== key) {
    const res = await api<{ order: OrderConfirmation; payment?: Payment }>('/api/checkout', request);
    if (!res.payment) return res.order; // Online payments are off: the order is already placed.
    open = { key, order: res.order, payment: res.payment };
  }
  const { order, payment } = open;
  await loadRazorpay();
  return new Promise((resolve, reject) => {
    let failure = '';
    const checkout = new window.Razorpay!({
      key: payment.keyId,
      order_id: payment.razorpayOrderId,
      amount: payment.amount,
      currency: payment.currency,
      name: 'Bivaay Studio',
      description: order.orderId,
      image: `${window.location.origin}/images/logo.jpg`,
      prefill: { name: order.customerName, email: order.email, contact: order.phone },
      theme: { color: '#17464A' },
      handler: (result: RazorpayResult) => {
        open = null;
        resolve(verify(order, result));
      },
      modal: {
        ondismiss: () =>
          reject(
            new Error(
              failure
                ? `Payment fail ho gaya (${failure}). Aapka cart safe hai, dobara try karo.`
                : 'Payment cancel ho gaya. Cart safe hai, jab chaho dobara try karo.',
            ),
          ),
      },
    });
    checkout.on('payment.failed', (r) => {
      failure = r.error?.description ?? 'payment decline hua';
    });
    checkout.open();
  });
}
