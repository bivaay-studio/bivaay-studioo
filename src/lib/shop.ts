import type { Product } from '../types';

export type SortKey = 'newest' | 'oldest' | 'low' | 'high' | 'az' | 'za';

const byName = (a: Product, b: Product) => a.name.localeCompare(b.name);

export const SORTS: Record<SortKey, { label: string; compare: (a: Product, b: Product) => number }> = {
  newest: { label: 'Newest first', compare: (a, b) => b.createdAtMs - a.createdAtMs || byName(a, b) },
  oldest: { label: 'Oldest first', compare: (a, b) => a.createdAtMs - b.createdAtMs || byName(a, b) },
  low: { label: 'Price: low to high', compare: (a, b) => a.price - b.price || byName(a, b) },
  high: { label: 'Price: high to low', compare: (a, b) => b.price - a.price || byName(a, b) },
  az: { label: 'Name: A to Z', compare: byName },
  za: { label: 'Name: Z to A', compare: (a, b) => byName(b, a) },
};

export const PAGE_SIZES = [12, 24, 48] as const;

const norm = (s: string) => s.trim().toLowerCase();

/** Category + search + sort, the same filters the admin's product list has. */
export function queryProducts(products: Product[], opts: { category?: string | null; q?: string; sort: SortKey }): Product[] {
  const q = norm(opts.q ?? '');
  const category = opts.category ? norm(opts.category) : '';
  return products
    .filter((p) => !category || norm(p.category) === category)
    .filter((p) => !q || norm(p.name).includes(q) || norm(p.description).includes(q) || norm(p.category).includes(q))
    .sort(SORTS[opts.sort].compare);
}

/** Page numbers to show, with "…" for gaps: 1 … 4 5 6 … 20 */
export function pageWindow(current: number, pages: number): (number | '…')[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const keep = new Set([1, pages, current - 1, current, current + 1].filter((n) => n >= 1 && n <= pages));
  const sorted = [...keep].sort((a, b) => a - b);
  return sorted.flatMap((n, i) => (i > 0 && n - sorted[i - 1] > 1 ? (['…', n] as const) : [n]));
}
