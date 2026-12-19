export type CategoryId = string;

/** A category exactly as the admin created it. Products point to it by name. */
export interface CategoryItem {
  id: string;
  name: string;
  image: string;
}

/** A product exactly as the admin saved it. Nothing here is hardcoded in the shop. */
export interface Product {
  id: string;
  name: string;
  /** Price of the first option (what the card shows). */
  price: number;
  category: string;
  description: string;
  image: string;
  gallery: string[];
  alt: string;
  variants: string[];
  prices: Record<string, number>;
  /** Admin-set price of the Bivaay ribbon wrap + handwritten card for this product. */
  giftPrice: number;
  /** Admin-set shipping price for this product (0 = free). */
  shippingPrice: number;
  bestseller: boolean;
  createdAtMs: number;
}

/** Store-wide details the admin controls (Admin > Settings). */
export interface StoreSettings {
  /** Digits only, with country code, e.g. 919876543210. Empty = not set yet. */
  whatsapp: string;
  email: string;
}

export interface CartItem {
  key: string;
  productId: string;
  name: string;
  price: number;
  image: string;
  variant: string;
  personalisationNote?: string;
  qty: number;
  giftPrice?: number;
  shippingPrice?: number;
}

export interface PrincipleItem {
  icon: string;
  iconColorClass: string;
  title: string;
  description: string;
}

export interface ReviewItem {
  id: string;
  name: string;
  city: string;
  quote: string;
  rating: number;
}

/** A product review as shown in the shop (only reviews the admin leaves visible reach here). */
export interface ProductReview {
  id: string;
  productId: string;
  name: string;
  city: string;
  text: string;
  /** Whole number 1 to 5. */
  rating: number;
  verified: boolean;
  createdAtMs: number;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface OrderConfirmation {
  orderId: string;
  customerName: string;
  phone: string;
  email: string;
  address: string;
  /** Area / town / post office name (optional). */
  area?: string;
  city: string;
  state?: string;
  pincode: string;
  giftWrap: boolean;
  giftMessage: string;
  items: Omit<CartItem, 'key' | 'image'>[];
  subtotal: number;
  wrapFee: number;
  shippingFee: number;
  total: number;
  createdAt: string;
  paymentStatus?: 'pending' | 'paid' | 'verifying';
  paymentId?: string;
}

export interface CustomOrderBrief {
  id: string;
  name: string;
  phone: string;
  craftType: string;
  budgetRange: string;
  idea: string;
  createdAt: string;
}
