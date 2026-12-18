import type { Product } from '../types';
import { retryCatalog, useCatalog } from '../lib/live';
import { ProductCard } from './ProductCard';
import { Icon, Loader, LoadError, primaryButton } from './ui';

interface BestsellersSectionProps {
  wishlistIds: string[];
  onOpenShop: () => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
}

/** Home page: only the products the admin ticked as "Bestseller". Everything else lives on the Shop page. */
export function BestsellersSection({ wishlistIds, onOpenShop, onAddToCart, onToggleWishlist, onOpenProduct }: BestsellersSectionProps) {
  const { products, loading, failed } = useCatalog();
  const bestsellers = products.filter((p) => p.bestseller);

  return (
    <section id="bestsellers" className="pt-4 pb-8 sm:py-18 bg-surface sm:border-t sm:border-outline">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex flex-col gap-4 sm:gap-8">
        <div className="sm:hidden flex items-baseline justify-between gap-2 border-t border-outline pt-4">
          <h2 className="font-headline text-[26px] leading-8 font-semibold tracking-[-0.25px] text-primary">Sabke Favourite</h2>
          {!loading && <span className="font-body text-body-sm text-on-surface-muted tabular-nums">{bestsellers.length} {bestsellers.length === 1 ? 'item' : 'items'}</span>}
        </div>
        <div className="max-sm:hidden flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="font-accent text-accent-note text-secondary">Pasand aaya? Cart mein daalo.</span>
            <h2 className="font-headline text-headline-lg text-primary text-balance">Sabke favourite. Aapke bhi ho sakte hain.</h2>
            <p className="font-body text-body-lg text-on-surface-muted">Ye woh products hain jo cart mein jaane se khud ko rok nahi paate.</p>
          </div>
          <button
            type="button"
            onClick={onOpenShop}
            className="inline-flex items-center gap-1.5 shrink-0 px-5 py-2 rounded-full border border-primary text-primary font-label text-label-lg hover:bg-primary-container transition-colors cursor-pointer whitespace-nowrap self-start md:self-auto"
          >
            Shop All
            <Icon name="arrow_forward" className="text-title-md" />
          </button>
        </div>

        {loading ? (
          <Loader label="Gifts load ho rahe hain..." />
        ) : failed && products.length === 0 ? (
          <LoadError onRetry={retryCatalog} />
        ) : bestsellers.length === 0 ? (
          <div className="py-12 px-6 rounded-xl border border-outline bg-surface-container-low text-center flex flex-col items-center gap-4">
            <Icon name="inventory_2" className="text-headline-lg text-muted-sage-green" />
            <p className="font-body text-body-md text-on-surface-muted max-w-md">Bestsellers jald aa rahe hain. Tab tak saare handmade gifts dekh lo!</p>
            <button type="button" onClick={onOpenShop} className={primaryButton}>Shop All</button>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-8 items-stretch">
            {bestsellers.map((product) => (
              <ProductCard
                key={product.id}
                compactOnMobile
                mobileOnlyBadge
                badge="Bestseller"
                product={product}
                isWishlisted={wishlistIds.includes(product.id)}
                onOpen={onOpenProduct}
                onAddToCart={onAddToCart}
                onToggleWishlist={onToggleWishlist}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
