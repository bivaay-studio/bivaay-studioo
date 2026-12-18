import { useMemo, useState } from 'react';
import { MAX_QTY } from '../../shared/catalog.js';
import { ProductReviews, RatingLine } from '../components/ProductReviews';
import { StudioImage } from '../components/StudioImage';
import { Icon, primaryButton, QtyStepper } from '../components/ui';
import { PRODUCT_INFO } from '../data/studioData';
import { rupees } from '../lib/format';
import type { Product } from '../types';

interface ProductPageProps {
  product: Product;
  products: Product[];
  isWishlisted: boolean;
  onHome: () => void;
  /** Opens the Shop page, optionally on one category. */
  onOpenShop: (category?: string | null) => void;
  onAddToCart: (product: Product, variant: string, note: string | undefined, qty: number) => void;
  onToggleWishlist: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
}

export function ProductPage({ product, products, isWishlisted, onHome, onOpenShop, onAddToCart, onToggleWishlist, onOpenProduct }: ProductPageProps) {
  const [pickedVariant, setPickedVariant] = useState<string | null>(null);
  const [pickedImage, setPickedImage] = useState<string | null>(null);
  const [qty, setQty] = useState(1);

  // The admin can change options and photos while this page is open, so a stale pick falls back to the live data.
  const variant = pickedVariant && product.variants.includes(pickedVariant) ? pickedVariant : product.variants[0];
  const image = pickedImage && product.gallery.includes(pickedImage) ? pickedImage : product.image;

  const prices = product.variants.map((v) => product.prices[v]);
  const showPrices = new Set(prices).size > 1;

  // Same category first, then the rest. `products` is already newest first.
  const related = useMemo(
    () =>
      products
        .filter((p) => p.id !== product.id)
        .sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category))
        .slice(0, 3),
    [products, product.id, product.category],
  );

  const info = [
    ['Kya milega box mein?', PRODUCT_INFO.box, true],
    ['Care kaise karein?', PRODUCT_INFO.care, false],
  ] as const;

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-4 pb-12">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 font-body text-body-sm text-on-surface-muted pb-4">
        <button type="button" onClick={onHome} className="hover:text-primary cursor-pointer">Home</button>
        <span aria-hidden="true">/</span>
        <button type="button" onClick={() => onOpenShop(null)} className="hover:text-primary cursor-pointer">Shop</button>
        {product.category && (
          <>
            <span aria-hidden="true">/</span>
            <button type="button" onClick={() => onOpenShop(product.category)} className="hover:text-primary cursor-pointer">{product.category}</button>
          </>
        )}
        <span aria-hidden="true">/</span>
        <span aria-current="page" className="text-on-surface font-semibold">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-10 items-start">
        <div className="min-w-0 flex flex-col gap-3">
          <StudioImage key={image} src={image} alt={product.alt} className="w-full aspect-square md:aspect-[4/5] object-cover rounded-md border border-outline" />
          {product.gallery.length > 1 && (
            <div className="grid grid-cols-3 gap-3">
              {product.gallery.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setPickedImage(src)}
                  aria-label={`Show photo ${i + 1}`}
                  aria-pressed={image === src}
                  className={`rounded-md overflow-hidden border cursor-pointer ${image === src ? 'border-primary ring-1 ring-primary' : 'border-outline'}`}
                >
                  <StudioImage src={src} alt="" className="w-full aspect-square object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0 flex flex-col gap-4">
          <div className="flex items-center gap-3 min-h-10">
            {product.bestseller && <span className="px-2.5 py-1 rounded-full bg-secondary text-on-secondary font-label text-label-sm">Bestseller</span>}
            <button
              type="button"
              onClick={() => onToggleWishlist(product)}
              aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              aria-pressed={isWishlisted}
              className={`ml-auto w-10 h-10 rounded-full border flex items-center justify-center shrink-0 cursor-pointer ${isWishlisted ? 'border-secondary text-secondary' : 'border-outline hover:text-secondary'}`}
            >
              <Icon name="favorite" filled={isWishlisted} className="text-title-lg" />
            </button>
          </div>
          <h1 className="font-headline text-display-lg text-primary text-balance break-words">{product.name}</h1>
          <RatingLine productId={product.id} />
          <p className="font-title text-headline-md text-primary tabular-nums">{rupees(product.prices[variant])}</p>
          {product.description && <p className="font-body text-body-lg text-on-surface-muted">{product.description}</p>}
          <p className="font-body text-body-sm text-on-surface-muted">{PRODUCT_INFO.dispatch}</p>

          {product.variants.length > 1 && (
            <fieldset className="flex flex-col gap-2">
              <legend className="font-label text-label-lg mb-2">Size / option chuno:</legend>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v, i) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setPickedVariant(v)}
                    aria-pressed={v === variant}
                    className={`px-4 py-2 rounded-full border font-label text-label-sm cursor-pointer ${v === variant ? 'bg-primary text-on-primary border-primary' : 'border-outline hover:border-primary'}`}
                  >
                    {v}
                    {showPrices && ` (${rupees(prices[i])})`}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <div className="flex items-center gap-3">
            <QtyStepper qty={qty} label={product.name} onChange={(d) => setQty((q) => Math.min(MAX_QTY, Math.max(1, q + d)))} />
            <button type="button" onClick={() => onAddToCart(product, variant, undefined, qty)} className={`${primaryButton} flex-1 min-w-0 py-3`}>
              <Icon name="shopping_bag" className="text-title-md" />
              Cart mein daalo
            </button>
          </div>

          <div className="flex flex-col gap-2 pt-2">
            {info.map(([title, body, open]) => (
              <details key={title} open={open} className="group rounded-md border border-outline bg-surface-container-low">
                <summary className="flex items-center justify-between gap-4 p-4 cursor-pointer list-none font-title text-title-md">
                  {title}
                  <Icon name="add" className="text-primary group-open:rotate-45 transition-transform shrink-0" />
                </summary>
                <p className="px-4 pb-4 font-body text-body-sm text-on-surface-muted">{body}</p>
              </details>
            ))}
          </div>
        </div>
      </div>

      <ProductReviews product={product} />

      {related.length > 0 && (
        <section className="mt-10 pt-8 border-t border-outline">
          <h2 className="font-headline text-headline-lg text-primary mb-5">Ye bhi pasand aayenge</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-6">
            {related.map((p) => (
              <button key={p.id} type="button" onClick={() => onOpenProduct(p)} className="min-w-0 text-left rounded-md border border-outline overflow-hidden flex flex-col hover:border-primary cursor-pointer">
                <StudioImage src={p.image} alt={p.alt} className="w-full aspect-[3/4] object-cover" />
                <span className="flex flex-col lg:flex-row lg:items-center justify-between gap-1 p-3 font-title text-label-lg">
                  {p.name}
                  <span className="text-primary tabular-nums">{rupees(p.price)}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
