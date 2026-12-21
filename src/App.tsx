/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AboutAndCustomSection } from './components/AboutAndCustomSection';
import { CartDrawer } from './components/CartDrawer';
import { BestsellersSection } from './components/BestsellersSection';
import { CategoriesSection } from './components/CategoriesSection';
import { CustomOrderModal } from './components/CustomOrderModal';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { ReviewsFaqNewsletter } from './components/ReviewsFaqNewsletter';
import { Loader, primaryButton } from './components/ui';
import { WishlistDrawer } from './components/WishlistDrawer';
import { useCatalog } from './lib/live';
import { MAX_QTY } from '../shared/catalog.js';
import { navigate, parseRoute, shopPath, useRoute, useStored } from './lib/hooks';
import { useWhatsApp } from './lib/whatsapp';
import type { PolicyPath } from './data/policies';
import { CheckoutPage } from './pages/CheckoutPage';
import { ContactPage } from './pages/ContactPage';
import { OrderPage } from './pages/OrderPage';
import { PolicyPage } from './pages/PolicyPage';
import { ProductPage } from './pages/ProductPage';
import { ShopPage } from './pages/ShopPage';
import type { CartItem, OrderConfirmation, Product } from './types';

const CART_STORAGE_KEY = 'bivaay_studio_cart_v1';
const WISHLIST_STORAGE_KEY = 'bivaay_studio_wishlist_v1';
const ORDERS_STORAGE_KEY = 'bivaay_studio_orders_v1';

const PAGES = ['', 'shop', 'product', 'checkout', 'order', 'contact', 'terms', 'shipping', 'privacy'];

const restoreCart = (items: CartItem[], products: Product[]) =>
  items.flatMap((item) => {
    const product = products.find((p) => p.id === item.productId);
    if (!product) return [];
    const variant = product.variants.includes(item.variant) ? item.variant : product.variants[0];
    const key = `${product.id}::${variant}::${item.personalisationNote ?? ''}`;
    return [{ ...item, key, variant, name: product.name, image: product.image, price: product.prices[variant], giftPrice: product.giftPrice, shippingPrice: product.shippingPrice, qty: Math.min(item.qty, MAX_QTY) }];
  });

export default function App() {
  const [storedCart, setCart] = useStored<CartItem[]>(CART_STORAGE_KEY, []);
  const [wishlistIds, setWishlistIds] = useStored<string[]>(WISHLIST_STORAGE_KEY, []);
  const [orders, setOrders] = useStored<OrderConfirmation[]>(ORDERS_STORAGE_KEY, []);
  const [giftWrap, setGiftWrap] = useStored('bivaay_studio_giftwrap_v2', false);
  const catalog = useCatalog();
  const { products } = catalog;
  const whatsapp = useWhatsApp();
  // Only sync the cart with the catalogue once products have really arrived,
  // otherwise a slow or failed load would empty a customer's cart.
  const productsReady = catalog.status.products === 'ready';
  const syncCart = (items: CartItem[]) => (productsReady ? restoreCart(items, products) : items);
  const cart = useMemo(() => syncCart(storedCart), [storedCart, products, productsReady]);
  useEffect(() => {
    if (storedCart.some((i) => i.image)) setCart(storedCart.map((i) => ({ ...i, image: '' })));
  }, [storedCart]);

  const route = useRoute();
  const { path, params } = parseRoute(route);
  const [, page = '', id = ''] = path.split('/');
  const product = page === 'product' ? products.find((p) => p.id === id) : undefined;
  const order = page === 'order' ? orders.find((o) => o.orderId === id) : undefined;
  const isHome = path === '/';
  const isShop = page === 'shop';
  const pendingSection = useRef<string | null>(null);
  const homeScroll = useRef(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    setCartOpen(false);
    setWishlistOpen(false);
    setCustomModalOpen(false);
    const section = pendingSection.current;
    pendingSection.current = null;
    if (section) document.getElementById(section)?.scrollIntoView();
    else window.scrollTo({ top: isHome ? homeScroll.current : 0, behavior: 'instant' });
  }, [path]);

  // Search belongs to the Shop page only.
  useEffect(() => {
    if (!isShop) setSearchQuery('');
  }, [isShop]);

  const overlayOpen = cartOpen || wishlistOpen || customModalOpen;
  useEffect(() => {
    document.body.style.overflow = overlayOpen ? 'hidden' : '';
  }, [overlayOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCartOpen(false);
        setWishlistOpen(false);
        setCustomModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  };

  const openPage = (path: string) => {
    if (isHome) homeScroll.current = window.scrollY;
    navigate(path);
  };

  const openProduct = (p: Product) => openPage(`/product/${p.id}`);

  const goToSection = (section: string) => {
    if (isHome) {
      document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' });
    } else {
      pendingSection.current = section;
      navigate('/');
    }
  };

  const openShop = (category?: string | null) => {
    if (isHome) homeScroll.current = window.scrollY;
    navigate(shopPath(category));
    if (isShop) window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /** Filters on the Shop page replace the history entry, so Back leaves the shop in one step. */
  const selectShopCategory = (category: string | null) => navigate(shopPath(category), true);

  const handleAddToCart = (
    product: Product,
    variant = product.variants[0],
    personalisationNote?: string,
    qty = 1,
  ) => {
    const key = `${product.id}::${variant}::${personalisationNote ?? ''}`;
    setCart((stored) => {
      const prev = syncCart(stored);
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, qty: Math.min(item.qty + qty, MAX_QTY) } : item,
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          name: product.name,
          price: product.prices[variant],
          giftPrice: product.giftPrice,
          shippingPrice: product.shippingPrice,
          image: '',
          variant,
          personalisationNote,
          qty,
        },
      ];
    });
    showToast(`${product.name} cart mein aa gaya!`);
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCart((prev) =>
      syncCart(prev)
        .map((item) => (item.key === key ? { ...item, qty: Math.min(item.qty + delta, MAX_QTY) } : item))
        .filter((item) => item.qty > 0),
    );
  };

  const handleRemoveCartItem = (key: string) => {
    setCart((prev) => syncCart(prev).filter((item) => item.key !== key));
  };

  const handleToggleWishlist = (product: Product) => {
    const exists = wishlistIds.includes(product.id);
    setWishlistIds((prev) =>
      exists ? prev.filter((id) => id !== product.id) : [...prev, product.id],
    );
    showToast(exists ? 'Wishlist se hata diya.' : 'Dil mein save kar liya!');
  };

  const wishlistedProducts = useMemo(
    () => products.filter((p) => wishlistIds.includes(p.id)),
    [wishlistIds, products],
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart],
  );

  const notFound = (message: string) => (
    <div className="max-w-xl mx-auto px-6 py-20 text-center flex flex-col items-center gap-4">
      <h1 className="font-headline text-headline-lg text-primary">{message}</h1>
      <button type="button" onClick={() => openShop()} className={primaryButton}>Shop All</button>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <Header
        path={path}
        cartCount={cartCount}
        wishlistCount={wishlistIds.length}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenCart={() => setCartOpen(true)}
        onOpenWishlist={() => setWishlistOpen(true)}
        onOpenShop={() => openShop()}
        onGoToSection={goToSection}
        onOpenCustom={() => setCustomModalOpen(true)}
      />

      <main className="flex-1">
        {isHome && (
          <>
            <Hero onExploreGifts={() => openShop()} onOpenCustomModal={() => setCustomModalOpen(true)} />

            <CategoriesSection onSelectCategory={(name) => openShop(name)} />

            <BestsellersSection
              wishlistIds={wishlistIds}
              onOpenShop={() => openShop()}
              onAddToCart={(p) => handleAddToCart(p)}
              onToggleWishlist={handleToggleWishlist}
              onOpenProduct={openProduct}
            />

            <AboutAndCustomSection onShopBulk={() => openShop()} />

            <ReviewsFaqNewsletter />
          </>
        )}

        {isShop && (
          <ShopPage
            category={params.get('category')}
            searchQuery={searchQuery}
            wishlistIds={wishlistIds}
            onSelectCategory={selectShopCategory}
            onClearSearch={() => setSearchQuery('')}
            onAddToCart={(p) => handleAddToCart(p)}
            onToggleWishlist={handleToggleWishlist}
            onOpenProduct={openProduct}
          />
        )}

        {page === 'product' &&
          (product ? (
            <ProductPage
              key={product.id}
              product={product}
              products={products}
              isWishlisted={wishlistIds.includes(product.id)}
              onHome={() => goToSection('home')}
              onOpenShop={openShop}
              onAddToCart={handleAddToCart}
              onToggleWishlist={handleToggleWishlist}
              onOpenProduct={openProduct}
            />
          ) : catalog.loading ? (
            <Loader label="Gift load ho raha hai..." />
          ) : (
            notFound('Ye gift ab available nahi hai.')
          ))}

        {page === 'contact' && <ContactPage />}
        {(page === 'terms' || page === 'shipping' || page === 'privacy') && (
          <PolicyPage path={path as PolicyPath} onOpenContact={() => openPage('/contact')} />
        )}
        {page === 'checkout' && (
          <CheckoutPage
            items={cart}
            giftWrap={giftWrap}
            onGiftWrapChange={setGiftWrap}
            onUpdateQty={handleUpdateQty}
            onShop={() => openShop()}
            onPlaced={(placed) => {
              setOrders((prev) => [placed, ...prev]);
              setCart([]);
              navigate(`/order/${placed.orderId}`);
            }}
          />
        )}
        {page === 'order' && (order ? <OrderPage order={order} onShop={() => openShop()} /> : notFound('Ye order nahi mila.'))}
        {!PAGES.includes(page) && notFound('Ye page nahi mila.')}
      </main>

      <Footer
        onGoToSection={goToSection}
        onOpenPage={openPage}
        onOpenShop={() => openShop()}
        onOpenCustom={() => setCustomModalOpen(true)}
      />

      {page !== 'checkout' && whatsapp.enabled && (
      <a
        href={whatsapp.url('Namaste! Mujhe Bivaay Studio ke gifts ke baare mein jaanna hai.')}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with us on WhatsApp"
        title="Chat with us on WhatsApp"
        className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xl transition-transform duration-200 hover:scale-110 hover:bg-[#20BA5A] focus:outline-none focus:ring-4 focus:ring-[#25D366]/40"
      >
        <svg viewBox="0 0 32 32" className="h-8 w-8" fill="currentColor" aria-hidden="true">
          <path d="M16.02 3C8.85 3 3.02 8.82 3.02 15.98c0 2.29.6 4.52 1.74 6.49L3 29l6.7-1.75a13 13 0 0 0 6.31 1.62h.01c7.16 0 12.99-5.82 13-12.98A12.9 12.9 0 0 0 25.22 6.7 12.9 12.9 0 0 0 16.02 3Zm0 23.68h-.01a10.8 10.8 0 0 1-5.5-1.5l-.4-.24-3.98 1.04 1.06-3.88-.26-.4a10.72 10.72 0 0 1-1.65-5.72c0-5.93 4.83-10.76 10.77-10.76 2.87 0 5.57 1.12 7.6 3.15a10.7 10.7 0 0 1 3.15 7.61c0 5.94-4.83 10.77-10.78 10.77Zm5.9-8.06c-.32-.16-1.9-.94-2.2-1.05-.3-.1-.5-.16-.7.16-.2.32-.8 1.05-.98 1.27-.18.21-.36.24-.67.08-.32-.16-1.34-.5-2.55-1.58-.94-.84-1.58-1.88-1.77-2.2-.18-.31-.02-.48.14-.64.14-.14.32-.37.48-.55.16-.18.21-.32.32-.53.1-.21.05-.4-.03-.56-.08-.16-.7-1.7-.96-2.32-.25-.6-.5-.52-.69-.53h-.59c-.21 0-.55.08-.84.4-.29.32-1.1 1.08-1.1 2.63s1.13 3.05 1.29 3.26c.16.21 2.22 3.4 5.38 4.77.75.32 1.33.52 1.78.66.75.24 1.43.2 1.97.12.6-.09 1.9-.78 2.17-1.53.27-.76.27-1.4.19-1.53-.08-.13-.29-.21-.61-.37Z" />
        </svg>
      </a>
      )}

      <CartDrawer
        isOpen={cartOpen}
        items={cart}
        giftWrap={giftWrap}
        onGiftWrapChange={setGiftWrap}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCartItem}
        onCheckout={() => {
          setCartOpen(false);
          openPage('/checkout');
        }}
      />

      <WishlistDrawer
        isOpen={wishlistOpen}
        products={wishlistedProducts}
        onClose={() => setWishlistOpen(false)}
        onMoveToCart={(product) => {
          handleAddToCart(product);
          setWishlistOpen(false);
          setCartOpen(true);
        }}
        onRemoveFromWishlist={handleToggleWishlist}
      />

      <CustomOrderModal
        isOpen={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 sm:top-auto sm:bottom-6 left-1/2 -translate-x-1/2 z-50 w-max max-w-[calc(100%-2rem)] text-center bg-primary text-on-primary px-6 py-2 rounded-full font-label text-label-lg border border-warm-beige shadow-md"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
