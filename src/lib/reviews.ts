import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { api } from './api';
import { shopDb } from './live';

export const REVIEW_LIMITS = { name: 80, text: 1000, minText: 3 } as const;

export interface ReviewInput {
  productId: string;
  productName: string;
  name: string;
  email: string;
  rating: number;
  text: string;
}

/**
 * Posts a customer review.
 *  1. The review itself is saved so the shop can show it (admin can hide it any time).
 *  2. The customer's email goes to a separate admin-only record, so it is never public.
 *  3. The admin is told by email (and WhatsApp, if set up). A failed alert never loses the review.
 */
export async function submitReview(input: ReviewInput, honeypot = ''): Promise<void> {
  const db = shopDb();
  if (!db) throw new Error('Review abhi nahi bheja ja sakta. Thodi der mein try karo.');

  const review = {
    productId: input.productId,
    productName: input.productName.slice(0, 180),
    name: input.name.trim().slice(0, REVIEW_LIMITS.name),
    rating: Math.round(input.rating),
    text: input.text.trim().slice(0, REVIEW_LIMITS.text),
  };
  const email = input.email.trim().slice(0, 120);

  const reviewRef = doc(collection(db, 'stores/main/reviews'));
  const batch = writeBatch(db);
  batch.set(reviewRef, { ...review, visible: false, verified: false, source: 'customer', createdAt: serverTimestamp() });
  batch.set(doc(db, 'stores/main/reviewContacts', reviewRef.id), { reviewId: reviewRef.id, email, createdAt: serverTimestamp() });

  try {
    await batch.commit();
  } catch (e) {
    console.error('[shop] review not saved', e);
    throw new Error('Review save nahi ho paaya. Internet check karke dobara try karo.');
  }

  // Alert the admin. The review is already saved, so ignore any failure here.
  api('/api/review', { ...review, email, website: honeypot }).catch((e) => console.warn('[shop] review alert not sent', e));
}
