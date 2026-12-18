import { useEffect, useState } from 'react';
import { STUDIO_IMAGES } from '../data/studioData';
import { StudioImage } from './StudioImage';
import { NavDrawer } from './NavDrawer';
import { Icon } from './Icon';

const NAV = [
  ['home', 'Home'],
  ['shop', 'Shop All'],
  ['categories', 'Categories'],
  ['bestsellers', 'Bestsellers'],
  ['custom', 'Custom Orders'],
  ['about', 'About Us'],
] as const;

type NavKey = (typeof NAV)[number][0];

interface HeaderProps {
  /** Current page, e.g. "/", "/shop", "/product/abc". */
  path: string;
  cartCount: number;
  wishlistCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenShop: () => void;
  onGoToSection: (id: string) => void;
  onOpenCustom: () => void;
}

export function Header({ path, cartCount, wishlistCount, searchQuery, onSearchChange, onOpenCart, onOpenWishlist, onOpenShop, onGoToSection, onOpenCustom }: HeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [homeSection, setHomeSection] = useState<NavKey>('home');

  // Search lives on the Shop page only.
  const onShop = path === '/shop';
  useEffect(() => {
    if (!onShop) setSearchOpen(false);
  }, [onShop]);

  const activeNav: NavKey | null = onShop || path.startsWith('/product') ? 'shop' : path === '/' ? homeSection : null;

  const go = (key: NavKey) => {
    setMobileMenuOpen(false);
    if (key === 'custom') return onOpenCustom();
    if (key === 'shop') return onOpenShop();
    setHomeSection(key);
    onGoToSection(key === 'about' ? 'about-us' : key);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    document.getElementById('shop-results')?.scrollIntoView({ behavior: 'smooth' });
  };

  const links = (className: (active: boolean) => string) =>
    NAV.map(([key, label]) => (
      <button key={key} type="button" onClick={() => go(key)} aria-current={activeNav === key ? 'page' : undefined} className={className(activeNav === key)}>
        {label}
      </button>
    ));

  return (
    <header className="sticky top-0 z-40 bg-surface border-b border-outline">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-2 lg:gap-4">
        {/* Brand Logo */}
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            go('home');
          }}
          className="flex items-center gap-2 shrink-0 group"
        >
          <StudioImage
            src={STUDIO_IMAGES.logoEmblem}
            alt="Bivaay Studio Logo"
            className="max-[359px]:hidden w-11 h-11 sm:w-14 sm:h-14 rounded-full object-cover transition-transform duration-state-change group-hover:scale-105"
          />
          <div className="flex flex-col">
            <span className="font-headline text-title-md text-primary tracking-tight whitespace-nowrap">Bivaay Studio</span>
            <span className="max-[374px]:hidden font-accent text-[11px] sm:text-label-sm text-secondary whitespace-nowrap">thoda hatke, thoda pyaara</span>
          </div>
        </a>

        <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-5 xl:gap-6">
          {links((active) => `font-label text-label-lg whitespace-nowrap border-b-2 pb-1 pt-1.5 cursor-pointer ${active ? 'text-primary border-primary' : 'border-transparent hover:text-primary'}`)}
        </nav>

        {/* Right Utility Icons */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {onShop && (
            <button
              type="button"
              aria-label="Search gifts"
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((prev) => !prev)}
              className={`inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full border transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
                searchOpen || searchQuery.trim().length > 0
                  ? 'bg-primary-container text-primary border-primary'
                  : 'bg-surface text-on-surface border-outline hover:border-primary hover:text-primary'
              }`}
            >
              <Icon name="search" className="text-title-lg" />
            </button>
          )}

          <button
            type="button"
            aria-label="Wishlist"
            onClick={onOpenWishlist}
            className="relative inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-surface text-on-surface border border-outline hover:border-secondary hover:text-secondary transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            <Icon name="favorite" filled={wishlistCount > 0} className={`text-title-lg ${wishlistCount > 0 ? 'text-secondary' : ''}`} />
            {wishlistCount > 0 && (
              <span className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-5 h-5 px-1 rounded-full bg-secondary text-on-secondary font-label text-label-sm tabular-nums">
                {wishlistCount}
              </span>
            )}
          </button>

          <button
            type="button"
            aria-label="Shopping cart"
            onClick={onOpenCart}
            className="relative inline-flex items-center justify-center gap-1.5 w-9 h-9 sm:w-auto sm:h-10 sm:px-4 rounded-full bg-primary text-on-primary hover:bg-on-primary-container transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer whitespace-nowrap shrink-0"
          >
            <Icon name="shopping_bag" className="text-title-md" />
            <span className="font-label text-label-lg hidden sm:inline">Cart</span>
            <span role="status" className="max-sm:absolute max-sm:-top-1 max-sm:-right-1 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-secondary text-on-secondary font-label text-label-sm tabular-nums">
              <span>{cartCount}</span>
            </span>
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-surface text-on-surface border border-outline hover:border-primary hover:text-primary transition-colors duration-state-change cursor-pointer"
          >
            <Icon name={mobileMenuOpen ? 'close' : 'menu'} className="text-title-lg" />
          </button>
        </div>
      </div>

      {/* Expandable Search Bar (Shop page only) */}
      {onShop && searchOpen && (
        <div className="border-t border-outline bg-surface-container-low py-3 px-4 sm:px-6">
          <form onSubmit={handleSearchSubmit} className="max-w-[1280px] mx-auto flex items-center gap-2 sm:gap-4">
            <Icon name="search" className="text-on-surface-muted shrink-0 max-sm:hidden" />
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Kya dhoondh rahe ho? Naam ya category likho..."
              className="w-full min-w-0 bg-surface border border-outline rounded-full px-4 py-2 font-body text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                setSearchOpen(false);
              }}
              className="font-label text-label-lg text-on-surface-muted hover:text-primary px-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Band karo
            </button>
          </form>
        </div>
      )}

      {/* Mobile & tablet navigation drawer */}
      {mobileMenuOpen && <NavDrawer items={NAV} active={activeNav} onSelect={go} onClose={() => setMobileMenuOpen(false)} onOpenCustom={onOpenCustom} />}
    </header>
  );
}
