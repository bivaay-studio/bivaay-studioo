import { useEffect, useState, useSyncExternalStore } from 'react';

export function useStored<T>(key: string, initial: T, storage: () => Storage = () => localStorage) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = storage().getItem(key);
      return saved ? (JSON.parse(saved) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      storage().setItem(key, JSON.stringify(value));
    } catch {}
  }, [key, value]);
  return [value, setValue] as const;
}

const subscribe = (notify: () => void) => {
  window.addEventListener('hashchange', notify);
  return () => window.removeEventListener('hashchange', notify);
};

export const useRoute = () => useSyncExternalStore(subscribe, () => window.location.hash.replace(/^#/, '') || '/');

/** "/shop?category=Resin%20Art" -> { path: "/shop", params: { category: "Resin Art" } } */
export function parseRoute(route: string) {
  const [path = '/', query = ''] = route.split('?');
  return { path: path || '/', params: new URLSearchParams(query) };
}

export const shopPath = (category?: string | null) => (category ? `/shop?category=${encodeURIComponent(category)}` : '/shop');

/** `replace` swaps the current history entry instead of adding one (used for filters). */
export const navigate = (path: string, replace = false) => {
  if (replace) window.location.replace(`#${path}`);
  else window.location.hash = path;
};
