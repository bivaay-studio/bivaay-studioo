import { review } from '../server/review.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  const { status, json } = await review(req.body, process.env);
  res.status(status).json(json);
}
