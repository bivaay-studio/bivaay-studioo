import { checkoutConfig, createOrder } from '../server/checkout.js';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).json({ ok: false });
  const { status, json } = req.method === 'GET' ? checkoutConfig(process.env) : await createOrder(req.body, process.env);
  res.status(status).json(json);
}
