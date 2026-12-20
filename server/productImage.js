import { productsBase } from '../shared/products.js';

export const siteUrl = (env) => String(env.SITE_URL || 'https://bivaay.shop').replace(/\/+$/, '');

const MAX_BYTES = 2_500_000;
const DATA_URL = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/;
const CLOUDINARY = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.*)$/;

/** Small square version of a Cloudinary picture so emails stay light. Other addresses are used as they are. */
export function thumbnailUrl(url) {
  const m = CLOUDINARY.exec(url);
  if (!m) return url;
  const rest = m[2].replace(/^f_auto,q_auto,w_1000\//, '');
  return `${m[1]}w_240,h_240,c_fill,q_auto,f_jpg/${rest}`;
}

/**
 * The first picture of a product as real image bytes, for the product thumbnails in emails.
 * Emails cannot show pictures that are stored inside the database as text (data: addresses), and a picture
 * address that is only a path on the site needs the site name in front. This one address, /api/product-image?id=...,
 * works for all of them, and the answer is cached for a week.
 */
export async function productImage(id, env, fetchImpl = fetch) {
  const none = { status: 404 };
  if (!/^[\w-]{1,100}$/.test(String(id ?? ''))) return { status: 400 };
  const base = productsBase(env);
  if (!base) return none;
  try {
    const res = await fetchImpl(`${base.url}/${encodeURIComponent(id)}?key=${base.key}&mask.fieldPaths=images`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return none;
    const first = (await res.json())?.fields?.images?.arrayValue?.values?.[0]?.stringValue;
    if (!first) return none;

    const inline = DATA_URL.exec(first);
    if (inline) return done(inline[1], Buffer.from(inline[2].replace(/\s/g, ''), 'base64'));

    const target = first.startsWith('/') ? `${siteUrl(env)}${first}` : first;
    if (!target.startsWith('https://')) return none;
    const img = await fetchImpl(thumbnailUrl(target), { signal: AbortSignal.timeout(6000) });
    const type = img.headers.get('content-type') ?? '';
    if (!img.ok || !type.startsWith('image/')) return none;
    return done(type.split(';')[0], Buffer.from(await img.arrayBuffer()));
  } catch {
    return none;
  }
}

const done = (type, body) => (body.length && body.length <= MAX_BYTES ? { status: 200, type, body } : { status: 404 });
