import { giftPriceOf, shippingPriceOf } from '../../shared/catalog.js';
import { variantsOf } from '../../shared/products.js';
import type { CategoryItem, Product, ProductReview, StoreSettings } from '../types';

type Row = Record<string, any>;

const millis = (ts: any): number =>
  typeof ts?.toMillis === 'function' ? ts.toMillis() : typeof ts?.seconds === 'number' ? ts.seconds * 1000 : 0;

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** Products come only from the admin. Out-of-stock products are hidden. Newest first. */
export function toProducts(rows: Row[]): Product[] {
  return rows
    .filter((p) => p.available === true && text(p.name))
    .map((p): Product => {
      const gallery: string[] = (Array.isArray(p.images) ? p.images : []).filter((i: unknown) => typeof i === 'string' && i);
      const prices = variantsOf({ price: Number(p.price), options: typeof p.options === 'string' ? p.options : undefined });
      return {
        id: String(p.id),
        name: text(p.name),
        alt: text(p.name),
        category: text(p.category),
        description: text(p.description),
        image: gallery[0] ?? '',
        gallery,
        prices,
        variants: Object.keys(prices),
        price: Object.values(prices)[0] as number,
        giftPrice: giftPriceOf(p),
        shippingPrice: shippingPriceOf(p),
        bestseller: p.bestseller === true,
        createdAtMs: millis(p.createdAt),
      };
    })
    .sort((a, b) => b.createdAtMs - a.createdAtMs || a.name.localeCompare(b.name));
}

/** Categories come only from the admin, in the order the admin created them. */
export function toCategories(rows: Row[]): CategoryItem[] {
  return rows
    .filter((c) => text(c.name))
    .sort((a, b) => millis(a.createdAt) - millis(b.createdAt))
    .map((c) => ({ id: text(c.name), name: text(c.name), image: text(c.image) }));
}

export function toSettings(data: Row | undefined): StoreSettings {
  const email = text(data?.email);
  return {
    whatsapp: String(data?.whatsapp ?? '').replace(/\D/g, ''),
    email: /^\S+@\S+\.\S+$/.test(email) ? email : '',
  };
}

/** Only reviews the admin leaves visible. Newest first. */
export function toReviews(rows: Row[]): ProductReview[] {
  return rows
    .filter((r) => r.visible === true && text(r.productId) && text(r.name) && text(r.text))
    .map((r): ProductReview => ({
      id: String(r.id),
      productId: text(r.productId),
      name: text(r.name),
      city: text(r.city),
      text: text(r.text),
      rating: Math.min(5, Math.max(1, Math.round(Number(r.rating) || 5))),
      verified: r.verified === true,
      createdAtMs: millis(r.createdAt) || Date.now(),
    }))
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
}
