import { useSyncExternalStore } from 'react';
import { initializeApp } from 'firebase/app';
import { collection, doc, initializeFirestore, onSnapshot, query, where, type Firestore } from 'firebase/firestore';
import { toCategories, toProducts, toReviews, toSettings } from './catalog';
import type { CategoryItem, Product, ProductReview, StoreSettings } from '../types';

/**
 * The shop's single source of truth. Everything here is streamed live from the
 * admin's Firestore data, so an admin change shows up without refreshing.
 *
 * Status per source:
 *   loading - nothing received yet
 *   ready   - at least one snapshot received (data stays on screen even if the connection drops later)
 *   error   - never loaded and the last attempt failed (retries automatically)
 */
export type Status = 'loading' | 'ready' | 'error';
type Key = 'products' | 'categories' | 'settings' | 'reviews';

interface CatalogState {
  products: Product[];
  categories: CategoryItem[];
  settings: StoreSettings;
  reviews: ProductReview[];
  status: Record<Key, Status>;
}

const NO_SETTINGS: StoreSettings = { whatsapp: '', email: '' };

let state: CatalogState = {
  products: [],
  categories: [],
  settings: NO_SETTINGS,
  reviews: [],
  status: { products: 'loading', categories: 'loading', settings: 'loading', reviews: 'loading' },
};

const listeners = new Set<() => void>();
const set = (next: Partial<CatalogState>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};
const setStatus = (key: Key, status: Status) => set({ status: { ...state.status, [key]: status } });

/** The same entry points the Firestore listeners use. Also handy for tests. */
export const catalogStore = {
  setProducts: (rows: Record<string, any>[]) => set({ products: toProducts(rows), status: { ...state.status, products: 'ready' } }),
  setCategories: (rows: Record<string, any>[]) => set({ categories: toCategories(rows), status: { ...state.status, categories: 'ready' } }),
  setReviews: (rows: Record<string, any>[]) => set({ reviews: toReviews(rows), status: { ...state.status, reviews: 'ready' } }),
  setSettings: (data?: Record<string, any>) => set({ settings: data ? toSettings(data) : NO_SETTINGS, status: { ...state.status, settings: 'ready' } }),
};

type Restart = () => void;
const watchers: Restart[] = [];

function watch(key: Key, source: () => unknown, onData: (snap: any) => void) {
  let stop: () => void = () => {};
  let timer: number | undefined;
  let giveUp: number | undefined;
  let attempts = 0;

  const start = () => {
    window.clearTimeout(timer);
    window.clearTimeout(giveUp);
    stop();
    stop = (onSnapshot as any)(
      source(),
      (snap: any) => {
        attempts = 0;
        // An empty answer straight from the local cache is "no reply from the server yet", not
        // "the shop is empty". Keep loading, and show the retry state if the server stays silent.
        const cacheOnly = snap?.metadata?.fromCache && (snap.docs ? snap.docs.length === 0 : !snap.exists?.());
        if (cacheOnly && state.status[key] !== 'ready') {
          window.clearTimeout(giveUp);
          giveUp = window.setTimeout(() => {
            if (state.status[key] !== 'ready') setStatus(key, 'error');
          }, 8_000);
          return;
        }
        window.clearTimeout(giveUp);
        try {
          onData(snap);
        } catch (e) {
          console.error(`[shop] could not read ${key}`, e);
        }
      },
      (e: { code?: string; message: string }) => {
        const hint = e.code === 'permission-denied' ? ' (publish admin/firestore.rules in the Firebase console)' : '';
        console.error(`[shop] ${key}: ${e.code ?? 'error'} ${e.message}${hint}`);
        // A dropped listener never wipes what is already on screen.
        if (state.status[key] !== 'ready') setStatus(key, 'error');
        timer = window.setTimeout(start, Math.min(30_000, 1_500 * 2 ** attempts++));
      },
    );
  };

  start();
  watchers.push(() => {
    attempts = 0;
    start();
  });
}

let liveDb: Firestore | null = null;
/** The shop's Firestore connection (used to post customer reviews). Null when Firebase is not configured. */
export const shopDb = () => liveDb;

const env = import.meta.env;
if (env.VITE_FIREBASE_PROJECT_ID && env.VITE_FIREBASE_API_KEY) {
  const app = initializeApp({ apiKey: env.VITE_FIREBASE_API_KEY, projectId: env.VITE_FIREBASE_PROJECT_ID });
  const db: Firestore = liveDb = initializeFirestore(app, { experimentalAutoDetectLongPolling: true }, env.VITE_FIREBASE_DATABASE_ID || '(default)');
  const rows = (snap: any) => snap.docs.map((d: any) => ({ ...d.data(), id: d.id }));

  watch('products', () => collection(db, 'stores/main/products'), (snap) => catalogStore.setProducts(rows(snap)));
  watch('categories', () => collection(db, 'stores/main/categories'), (snap) => catalogStore.setCategories(rows(snap)));
  watch('settings', () => doc(db, 'stores/main/settings/site'), (snap) => catalogStore.setSettings(snap.exists() ? snap.data() : undefined));
  // Only reviews the admin leaves visible (the database rules allow nothing else to be read).
  watch('reviews', () => query(collection(db, 'stores/main/reviews'), where('visible', '==', true)), (snap) => catalogStore.setReviews(rows(snap)));

  // Reconnect straight away when the tab comes back or the network returns.
  const resume = () => {
    if (document.visibilityState === 'hidden') return;
    (Object.keys(state.status) as Key[]).forEach((k, i) => {
      if (state.status[k] === 'error') watchers[i]?.();
    });
  };
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('online', resume);
} else {
  console.error('[shop] Firebase is not configured. Add VITE_FIREBASE_API_KEY and VITE_FIREBASE_PROJECT_ID to shop/.env.local');
  set({ status: { products: 'error', categories: 'error', settings: 'error', reviews: 'error' } });
}

/** Try again now (the "Retry" button). */
export const retryCatalog = () => {
  (Object.keys(state.status) as Key[]).forEach((k, i) => {
    if (state.status[k] === 'error') {
      setStatus(k, 'loading');
      watchers[i]?.();
    }
  });
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const useCatalog = () => {
  const s = useSyncExternalStore(subscribe, () => state);
  const parts = [s.status.products, s.status.categories];
  return {
    ...s,
    /** First load of products/categories is still running. */
    loading: parts.includes('loading') && !parts.includes('error'),
    /** First load failed (and keeps retrying in the background). */
    failed: parts.includes('error'),
  };
};

export const useSettings = () => useSyncExternalStore(subscribe, () => state.settings);

/** Visible reviews of one product, newest first, plus the numbers for the summary card. */
export function useProductReviews(productId: string) {
  const all = useSyncExternalStore(subscribe, () => state.reviews);
  const reviews = all.filter((r) => r.productId === productId);
  const count = reviews.length;
  const average = count ? reviews.reduce((sum, r) => sum + r.rating, 0) / count : 0;
  const counts = [5, 4, 3, 2, 1].map((stars) => reviews.filter((r) => r.rating === stars).length);
  return { reviews, count, average, counts };
}

/** Every visible review of every product, newest first (used by the homepage). */
export const useAllReviews = () => useSyncExternalStore(subscribe, () => state.reviews);
