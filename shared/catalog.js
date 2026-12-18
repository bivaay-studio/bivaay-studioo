// Products come only from the admin panel.
export const CATALOG = {};

// Fallback prices, used only for a product the admin has not given its own Gift / Shipping price yet.
export const FEES = { shipping: 79, giftWrap: 49 };
export const MAX_QTY = 20;

export const priceOf = (productId, variant) => CATALOG[productId]?.variants[variant];

const fee = (v, fallback) => {
  const n = v === '' || v == null ? NaN : Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : fallback;
};

/** Gift price (Bivaay ribbon wrap + handwritten card) the admin set for one product. */
export const giftPriceOf = (p) => fee(p?.giftPrice, FEES.giftWrap);
/** Shipping price the admin set for one product. 0 means free shipping for it. */
export const shippingPriceOf = (p) => fee(p?.shippingPrice, FEES.shipping);

/**
 * Shipping and gift wrap are decided per product by the admin.
 * Each different product in the cart is charged once (not per quantity).
 */
export function totalsFor(items, giftWrap) {
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const perProduct = new Map();
  for (const i of items) if (!perProduct.has(i.productId)) perProduct.set(i.productId, i);
  let shippingFee = 0;
  let giftFee = 0;
  for (const i of perProduct.values()) {
    shippingFee += shippingPriceOf(i);
    giftFee += giftPriceOf(i);
  }
  const wrapFee = items.length && giftWrap ? giftFee : 0;
  return { subtotal, shippingFee, wrapFee, total: subtotal + shippingFee + wrapFee };
}
