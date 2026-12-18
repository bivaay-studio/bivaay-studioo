import { useEffect, useMemo, useRef, useState } from 'react';
import { CategoryTile } from '../components/CategoryTile';
import { ProductCard } from '../components/ProductCard';
import { Icon, Loader, LoadError, primaryButton } from '../components/ui';
import { retryCatalog, useCatalog } from '../lib/live';
import { PAGE_SIZES, pageWindow, queryProducts, SORTS, type SortKey } from '../lib/shop';
import type { Product } from '../types';

interface ShopPageProps {
  /** Selected category (from the address bar), or null for everything. */
  category: string | null;
  searchQuery: string;
  wishlistIds: string[];
  onSelectCategory: (name: string | null) => void;
  onClearSearch: () => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
}

const selectClass =
  'rounded-full bg-surface border border-outline px-4 py-2 font-body text-body-sm text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary cursor-pointer';

/**
 * Shop All: categories on top, every product below.
 * Filters match the admin's product list: category, search, sort and page size.
 */
export function ShopPage({ category, searchQuery, wishlistIds, onSelectCategory, onClearSearch, onAddToCart, onToggleWishlist, onOpenProduct }: ShopPageProps) {
  const { products, categories, loading, failed } = useCatalog();
  const [sort, setSort] = useState<SortKey>('newest');
  const [perPage, setPerPage] = useState<number>(PAGE_SIZES[0]);
  const [page, setPage] = useState(1);
  const results = useRef<HTMLDivElement>(null);

  useEffect(() => setPage(1), [category, searchQuery, sort, perPage]);

  const matches = useMemo(() => queryProducts(products, { category, q: searchQuery, sort }), [products, category, searchQuery, sort]);
  const pages = Math.max(1, Math.ceil(matches.length / perPage));
  const current = Math.min(page, pages);
  const first = (current - 1) * perPage;
  const visible = matches.slice(first, first + perPage);
  const searching = searchQuery.trim().length > 0;
  const selected = category?.trim().toLowerCase() ?? '';

  const goToPage = (n: number) => {
    setPage(n);
    results.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const showAll = () => {
    onClearSearch();
    onSelectCategory(null);
  };

  const pageButton = 'h-10 min-w-10 px-3 rounded-full border font-label text-label-lg cursor-pointer';

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-12 flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <span className="font-accent text-accent-note text-secondary">Sab kuch ek jagah.</span>
        <h1 className="font-headline text-display-lg text-primary text-balance">Shop All</h1>
        {!loading && !failed && <p className="font-body text-body-lg text-on-surface-muted">{products.length} handmade gifts, haath se bane aur dil se diye.</p>}
      </div>

      {/* Categories on top, same as the home page. */}
      {categories.length > 0 && (
        <div role="group" aria-label="Categories" className="flex gap-4 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 md:flex-wrap">
          <CategoryTile all size="md" name="Sab Dikhao" selected={!selected} onClick={() => onSelectCategory(null)} />
          {categories.map((c) => (
            <CategoryTile key={c.id} size="md" name={c.name} image={c.image} selected={selected === c.name.trim().toLowerCase()} onClick={() => onSelectCategory(c.name)} />
          ))}
        </div>
      )}

      <div id="shop-results" ref={results} className="scroll-mt-24 flex flex-col gap-6">
        {loading ? (
          <Loader label="Gifts load ho rahe hain..." />
        ) : failed && products.length === 0 ? (
          <LoadError onRetry={retryCatalog} />
        ) : (
          <>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <p className="font-body text-body-sm text-on-surface-muted tabular-nums" aria-live="polite">
                {matches.length === 0 ? 'No gifts found' : `Showing ${first + 1}–${Math.min(first + perPage, matches.length)} of ${matches.length} gifts`}
                {category && (
                  <>
                    {' '}in <strong className="text-primary font-semibold">{category}</strong>
                  </>
                )}
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="flex items-center gap-2 font-label text-label-lg text-on-surface whitespace-nowrap">
                  Sort
                  <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className={selectClass}>
                    {Object.entries(SORTS).map(([key, s]) => (
                      <option key={key} value={key}>{s.label}</option>
                    ))}
                  </select>
                </label>
                <label className="flex items-center gap-2 font-label text-label-lg text-on-surface whitespace-nowrap">
                  Per page
                  <select value={perPage} onChange={(e) => setPerPage(Number(e.target.value))} className={selectClass}>
                    {PAGE_SIZES.map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {searching && (
              <div className="flex items-center justify-between gap-4 py-2.5 px-4 rounded-md bg-surface-container-low border border-outline">
                <p className="font-body text-body-md text-on-surface min-w-0 break-words">
                  Search results for <span className="font-semibold text-primary">"{searchQuery.trim()}"</span>{' '}
                  <span className="text-on-surface-muted tabular-nums">({matches.length} found)</span>
                </p>
                <button type="button" onClick={onClearSearch} className="font-label text-label-lg text-secondary hover:underline whitespace-nowrap shrink-0 cursor-pointer">
                  Clear search
                </button>
              </div>
            )}

            {matches.length === 0 ? (
              <div className="py-12 px-6 rounded-xl border border-outline bg-surface-container-low text-center flex flex-col items-center gap-4">
                <Icon name="inventory_2" className="text-headline-lg text-muted-sage-green" />
                <div className="flex flex-col gap-1">
                  <h2 className="font-headline text-headline-md text-primary">
                    {products.length === 0 ? 'Shelf abhi khaali hai!' : 'Arey, aisa kuch abhi shelf pe nahi mila!'}
                  </h2>
                  <p className="font-body text-body-md text-on-surface-muted max-w-md mx-auto">
                    {products.length === 0 ? 'Naye handmade gifts jald aa rahe hain. Thodi der baad dekhna!' : 'Koi aur keyword ya category try karein, ya saare gifts wapas dekhein.'}
                  </p>
                </div>
                {products.length > 0 && (
                  <button type="button" onClick={showAll} className={primaryButton}>Sab Dikhao</button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-8 items-stretch">
                {visible.map((product) => (
                  <ProductCard
                    key={product.id}
                    compactOnMobile
                    product={product}
                    badge={product.bestseller ? 'Bestseller' : undefined}
                    isWishlisted={wishlistIds.includes(product.id)}
                    onOpen={onOpenProduct}
                    onAddToCart={onAddToCart}
                    onToggleWishlist={onToggleWishlist}
                  />
                ))}
              </div>
            )}

            {pages > 1 && (
              <nav aria-label="Pages" className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <button type="button" disabled={current === 1} onClick={() => goToPage(current - 1)} className={`${pageButton} border-outline disabled:opacity-40 disabled:cursor-default`}>
                  Prev
                </button>
                {pageWindow(current, pages).map((n, i) =>
                  n === '…' ? (
                    <span key={`gap-${i}`} aria-hidden="true" className="px-1 text-on-surface-muted">…</span>
                  ) : (
                    <button
                      key={n}
                      type="button"
                      aria-current={n === current ? 'page' : undefined}
                      onClick={() => goToPage(n)}
                      className={`${pageButton} tabular-nums ${n === current ? 'bg-primary text-on-primary border-primary' : 'border-outline hover:border-primary'}`}
                    >
                      {n}
                    </button>
                  ),
                )}
                <button type="button" disabled={current === pages} onClick={() => goToPage(current + 1)} className={`${pageButton} border-outline disabled:opacity-40 disabled:cursor-default`}>
                  Next
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}
