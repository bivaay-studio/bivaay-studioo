import { shippingPriceOf, totalsFor } from '../../shared/catalog.js';
import { rupees } from '../lib/format';
import type { CartItem } from '../types';
import { StudioImage } from './StudioImage';
import { GiftWrapToggle, Icon, primaryButton, QtyStepper, Totals } from './ui';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  giftWrap: boolean;
  onGiftWrapChange: (v: boolean) => void;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onCheckout: () => void;
}

export function CartDrawer({ isOpen, items, giftWrap, onGiftWrapChange, onClose, onUpdateQty, onRemoveItem, onCheckout }: CartDrawerProps) {
  if (!isOpen) return null;

  const totals = totalsFor(items, giftWrap);
  const giftFee = totalsFor(items, true).wrapFee;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-charcoal/40 backdrop-blur-[1px]" onClick={onClose} aria-hidden="true" />
      <aside aria-label="Shopping Cart" className="relative z-10 w-full max-w-md bg-surface border-l border-outline p-4 sm:p-6 flex flex-col h-full shadow-lg">
        <div className="flex items-center justify-between border-b border-outline pb-4 shrink-0">
          <h2 className="font-headline text-headline-md text-primary">Aapka Cart</h2>
          <button type="button" onClick={onClose} aria-label="Close cart" className="w-9 h-9 rounded-full border border-outline flex items-center justify-center hover:border-primary cursor-pointer">
            <Icon name="close" className="text-title-md" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto">
          <div className="py-4 flex flex-col gap-4">
            {items.length === 0 ? (
              <div className="py-12 px-4 flex flex-col items-center text-center gap-4">
                <Icon name="shopping_bag" className="text-headline-lg text-muted-sage-green" />
                <p className="font-body text-body-md text-on-surface-muted">Cart abhi khaali hai. Koi cute cheez daalo!</p>
              </div>
            ) : null}

            {items.map((item) => (
              <div key={item.key} className="flex items-start gap-3 p-3 border border-outline rounded-md">
                <StudioImage src={item.image} alt={item.name} className="w-16 h-20 rounded-sm object-cover border border-outline shrink-0" />
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-title text-title-md leading-tight">{item.name}</p>
                    <button type="button" onClick={() => onRemoveItem(item.key)} aria-label={`Remove ${item.name} from cart`} className="text-on-surface-muted hover:text-secondary cursor-pointer shrink-0">
                      <Icon name="delete" className="text-title-md" />
                    </button>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-muted">{item.variant}</p>
                  <p className="font-body text-body-sm text-on-surface-muted">Shipping: {shippingPriceOf(item) ? rupees(shippingPriceOf(item)) : 'Free'}</p>
                  {item.personalisationNote && <p className="font-accent text-body-sm text-secondary break-words">Note: "{item.personalisationNote}"</p>}
                  <div className="flex items-center justify-between pt-1">
                    <QtyStepper qty={item.qty} label={item.name} onChange={(d) => onUpdateQty(item.key, d)} />
                    <span className="font-title text-title-md text-primary tabular-nums">{rupees(item.price * item.qty)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {items.length > 0 && (
          <div className="border-t border-outline pt-4 flex flex-col gap-3 shrink-0">
            <GiftWrapToggle checked={giftWrap} onChange={onGiftWrapChange} fee={giftFee} />
            <Totals {...totals} />
            <button type="button" onClick={onCheckout} className={primaryButton}>
              Chalo, checkout karein
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
