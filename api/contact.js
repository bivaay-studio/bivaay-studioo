import { guard } from '../server/guard.js';
import { contact } from '../server/checkout.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  if (!(await guard(req, res, 'contact', 50, 100))) return;
  const { status, json } = await contact(req.body, process.env);
  res.status(status).json(json);
}
