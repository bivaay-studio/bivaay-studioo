import { verifyPayment } from '../server/checkout.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  const { status, json } = await verifyPayment(req.body, process.env);
  res.status(status).json(json);
}
