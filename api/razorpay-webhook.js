import { razorpayWebhook } from '../server/checkout.js';

export async function POST(request) {
  const { status, json } = await razorpayWebhook(await request.text(), request.headers.get('x-razorpay-signature'), process.env);
  return Response.json(json, { status });
}
