export const CATALOG: Record<string, { name: string; variants: Record<string, number> }>;
export const FEES: { shipping: number; giftWrap: number };
export const MAX_QTY: number;
export function priceOf(productId: string, variant: string): number | undefined;
export function giftPriceOf(p?: { giftPrice?: unknown } | null): number;
export function shippingPriceOf(p?: { shippingPrice?: unknown } | null): number;
export function totalsFor(
  items: { productId: string; price: number; qty: number; giftPrice?: number; shippingPrice?: number }[],
  giftWrap: boolean,
): { subtotal: number; shippingFee: number; wrapFee: number; total: number };
