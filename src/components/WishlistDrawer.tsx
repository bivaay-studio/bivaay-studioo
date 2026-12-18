import type { Product } from '../types';
import { StudioImage } from './StudioImage';
import { Icon } from './Icon';

interface WishlistDrawerProps {
  isOpen: boolean;
  products: Product[];
  onClose: () => void;
  onMoveToCart: (product: Product) => void;
  onRemoveFromWishlist: (product: Product) => void;
}

export function WishlistDrawer({
  isOpen,
  products,
  onClose,
  onMoveToCart,
  onRemoveFromWishlist,
}: WishlistDrawerProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-charcoal/40 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        aria-label="Wishlist"
        className="relative z-10 w-full max-w-md bg-surface border-l border-outline p-6 flex flex-col justify-between h-full shadow-lg"
      >
        <div className="flex items-center justify-between border-b border-outline pb-4">
          <div>
            <h2 className="font-headline text-headline-md text-primary">Dil Mein Saved</h2>
            <p className="font-body text-body-sm text-on-surface-muted">
              Aapke pasandeeda gifts
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wishlist"
            className="w-9 h-9 rounded-full border border-outline flex items-center justify-center hover:border-primary text-on-surface cursor-pointer"
          >
            <Icon name="close" className="text-title-md" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 flex flex-col gap-4">
          {products.length === 0 ? (
            <div className="py-12 px-4 flex flex-col items-center text-center gap-4 my-auto">
              <Icon name="favorite" className="text-headline-lg text-secondary" />
              <p className="font-body text-body-md text-on-surface-muted">
                Abhi koi gift wishlist mein nahi hai. Dil wala icon dabao aur save karo!
              </p>
            </div>
          ) : (
            products.map((product) => (
              <div
                key={product.id}
                className="flex items-center gap-4 p-3 border border-outline rounded-md bg-surface"
              >
                <StudioImage
                  src={product.image}
                  alt={product.alt}
                  className="w-16 h-20 rounded-sm object-cover border border-outline shrink-0"
                />
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-title text-title-md text-on-surface leading-tight">
                      {product.name}
                    </h3>
                    <span className="font-title text-title-md text-primary tabular-nums shrink-0">
                      ₹{product.price}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => onMoveToCart(product)}
                      className="px-4 py-1.5 rounded-full bg-primary text-on-primary font-label text-label-sm hover:bg-on-primary-container transition-colors cursor-pointer"
                    >
                      Cart mein daalo
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveFromWishlist(product)}
                      className="font-label text-label-sm text-on-surface-muted hover:text-secondary cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
