import { lookupPin } from '../server/pincode.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ ok: false });
  const { status, json } = await lookupPin(req.query?.pin);
  // A PIN's location never changes, so Vercel's CDN can keep good answers for a day. Failures are not cached.
  if (json.found) res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
  res.status(status).json(json);
}
