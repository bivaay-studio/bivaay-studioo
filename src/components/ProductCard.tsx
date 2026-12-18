import type { Product } from '../types';
import { rupees } from '../lib/format';
import { StudioImage } from './StudioImage';
import { Icon, primaryButton } from './ui';

interface ProductCardProps {
  product: Product;
  badge?: string;
  /** Phones only (<640px): square photo, round add button, name and price stacked. */
  compactOnMobile?: boolean;
  /** Hide the badge from 640px up. */
  mobileOnlyBadge?: boolean;
  isWishlisted: boolean;
  onOpen: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
}

export function ProductCard({ product, badge, compactOnMobile: compact, mobileOnlyBadge, isWishlisted, onOpen, onAddToCart, onToggleWishlist }: ProductCardProps) {
  return (
    <article className="bg-surface border border-outline rounded-md overflow-hidden flex flex-col justify-between h-full transition-transform duration-card-hover ease-card-hover hover:-translate-y-1">
      <div className={`relative ${compact ? 'max-sm:aspect-square sm:aspect-[3/4]' : 'aspect-[3/4]'} bg-surface-container-low overflow-hidden group`}>
        <button
          type="button"
          onClick={() => onOpen(product)}
          aria-label={`View details for ${product.name}`}
          className="w-full h-full block cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <StudioImage src={product.image} alt={product.alt} className="w-full h-full object-cover transition-transform duration-card-hover group-hover:scale-103" />
        </button>

        {badge && (
          <span role="status" className={`absolute top-1 left-1 px-2 py-1 sm:top-4 sm:left-4 sm:px-2.5 inline-flex items-center rounded-full font-label text-label-sm pointer-events-none bg-secondary text-on-secondary ${mobileOnlyBadge ? 'sm:hidden' : ''}`}>
            {badge}
          </span>
        )}

        <button
          type="button"
          onClick={() => onToggleWishlist(product)}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={isWishlisted}
          className={`absolute ${compact ? 'max-sm:top-1 max-sm:right-1 max-sm:w-7 max-sm:h-7 sm:top-4 sm:right-4 sm:w-9 sm:h-9' : 'top-4 right-4 w-9 h-9'} inline-flex items-center justify-center rounded-full bg-surface border border-outline hover:text-secondary transition-colors duration-state-change cursor-pointer ${
            isWishlisted ? 'text-secondary border-secondary/40' : 'text-on-surface'
          }`}
        >
          <Icon name="favorite" filled={isWishlisted} className="text-title-md" />
        </button>

        {compact && (
          <button type="button" onClick={() => onAddToCart(product)} aria-label={`Add ${product.name} to cart`} className="sm:hidden absolute bottom-1 right-1 w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center cursor-pointer">
            <Icon name="add" className="text-title-md" />
          </button>
        )}
      </div>

      {compact && (
        <div className="sm:hidden p-2 flex flex-col gap-1">
          <button type="button" onClick={() => onOpen(product)} className="text-left font-title text-label-lg text-on-surface truncate cursor-pointer">
            {product.name}
          </button>
          <span className="font-title text-title-md text-primary tabular-nums">{rupees(product.price)}</span>
        </div>
      )}

      <div className={`p-6 flex flex-col gap-4 flex-1 justify-between ${compact ? 'max-sm:hidden' : ''}`}>
        <div className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-2">
            <button type="button" onClick={() => onOpen(product)} className="text-left font-title text-title-lg text-on-surface hover:text-primary transition-colors cursor-pointer break-words min-w-0">
              {product.name}
            </button>
            <span className="font-title text-title-lg text-primary tabular-nums shrink-0">{rupees(product.price)}</span>
          </div>
          {product.description && <p className="font-body text-body-md text-on-surface-muted">{product.description}</p>}
        </div>

        <button type="button" onClick={() => onAddToCart(product)} className={`${primaryButton} w-full py-2.5`}>
          <Icon name="shopping_bag" className="text-title-md" />
          <span>Cart mein daalo</span>
        </button>
      </div>
    </article>
  );
}
