import { productImage } from '../server/productImage.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end();
  const out = await productImage(req.query?.id, process.env);
  if (out.status !== 200) return res.status(out.status).end();
  res.setHeader('Content-Type', out.type);
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000');
  res.status(200).send(out.body);
}
