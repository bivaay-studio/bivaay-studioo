import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { STUDIO_IMAGES } from '../data/studioData';
import { useWhatsApp } from '../lib/whatsapp';
import { Icon } from './ui';

const ICONS: Record<string, string> = { home: 'home', shop: 'storefront', categories: 'category', bestsellers: 'auto_awesome', custom: 'palette', about: 'favorite' };

interface NavDrawerProps<K extends string> {
  items: readonly (readonly [K, string])[];
  active: K | null;
  onSelect: (key: K) => void;
  onClose: () => void;
  onOpenCustom: () => void;
}

/** Slide-out menu for phones and tablets (below the desktop nav breakpoint). */
export function NavDrawer<K extends string>({ items, active, onSelect, onClose, onOpenCustom }: NavDrawerProps<K>) {
  const whatsapp = useWhatsApp();
  const closeRef = useRef<HTMLButtonElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const desktop = window.matchMedia('(min-width: 1024px)');
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close.current();
    const onResize = () => desktop.matches && close.current();
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    window.addEventListener('keydown', onKey);
    desktop.addEventListener('change', onResize);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
      desktop.removeEventListener('change', onResize);
      opener?.focus({ preventScroll: true });
    };
  }, []);

  // Unlock scrolling before navigating, so the target section can be scrolled to.
  const leave = (then: () => void) => {
    document.body.style.overflow = '';
    onClose();
    then();
  };

  const cta = 'mt-1 w-full inline-flex items-center justify-center gap-1 py-2 px-4 rounded-full bg-primary text-on-primary font-label text-label-lg cursor-pointer';

  return createPortal(
    <div className="lg:hidden">
      <div aria-hidden="true" onClick={onClose} className="fixed inset-0 z-50 bg-charcoal/40 animate-fade-in" />
      <aside role="dialog" aria-modal="true" aria-label="Mobile Navigation" className="fixed inset-y-0 left-0 z-50 w-80 max-w-[85vw] overflow-y-auto bg-surface border-r border-outline flex flex-col justify-between gap-4 animate-drawer-in">
        <div className="flex flex-col">
          <div className="px-4 h-16 shrink-0 border-b border-outline flex items-center justify-between gap-2">
            <button type="button" onClick={() => leave(() => onSelect('home' as K))} className="flex items-center gap-2 text-left cursor-pointer">
              <img src={STUDIO_IMAGES.logoEmblem} alt="" className="w-10 h-10 rounded-full object-cover" />
              <span className="flex flex-col">
                <span className="font-headline text-title-md text-primary">Bivaay Studio</span>
                <span className="font-label text-label-sm text-on-surface-muted">Handmade Gifts</span>
              </span>
            </button>
            <button ref={closeRef} type="button" aria-label="Close menu" onClick={onClose} className="shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-full border border-outline text-on-surface hover:bg-surface-container cursor-pointer">
              <Icon name="close" className="text-title-md" />
            </button>
          </div>

          <nav aria-label="Primary drawer navigation" className="p-4 flex flex-col gap-1">
            {items.map(([key, label]) => {
              const on = active === key;
              return (
                <button key={key} type="button" aria-current={on ? 'page' : undefined} onClick={() => leave(() => onSelect(key))}
                  className={`flex items-center justify-between px-4 py-2 rounded-full cursor-pointer ${on ? 'bg-primary text-on-primary' : 'text-on-surface hover:bg-surface-container'}`}>
                  <span className="flex items-center gap-2">
                    <Icon name={ICONS[key]} className={`text-title-md ${on ? '' : key === 'bestsellers' ? 'text-secondary' : 'text-primary'}`} />
                    <span className="font-label text-label-lg">{label}</span>
                  </span>
                  {key === 'bestsellers' ? (
                    <span className="px-2 py-1 rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm">Hot</span>
                  ) : (
                    <Icon name="chevron_right" className={`text-title-md ${on ? '' : 'text-on-surface-muted'}`} />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-outline flex flex-col gap-2">
          <div className="bg-warm-beige text-on-warm-beige rounded-md p-4 flex flex-col gap-1">
            <span className="font-accent text-accent-note text-secondary">Dimag mein kuch hatke hai?</span>
            <p className="font-body text-body-sm text-balance">Apna idea share karo, hum haath se bana denge.</p>
            {whatsapp.enabled ? (
              <a href={whatsapp.url('Hi! Mujhe ek custom gift banwana hai.')} target="_blank" rel="noopener noreferrer" onClick={onClose} className={cta}>
                <Icon name="chat" className="text-title-md" />
                WhatsApp pe baat karo
              </a>
            ) : (
              <button type="button" onClick={() => leave(onOpenCustom)} className={cta}>
                <Icon name="chat" className="text-title-md" />
                Apna idea bhejo
              </button>
            )}
          </div>
          <p className="font-label text-label-sm text-on-surface-muted text-center">Haath se bana • Dil se diya</p>
        </div>
      </aside>
    </div>,
    document.body,
  );
}
