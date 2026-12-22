import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { PUBLIC_ROUTES } from '../../config/siteConfig';
import { useCart } from '../../context/CartContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';

const NAV_LINKS = [
  { to: PUBLIC_ROUTES.home, label: 'Home', end: true },
  { to: PUBLIC_ROUTES.shop, label: 'Shop', end: false },
  { to: PUBLIC_ROUTES.weddingEvents, label: 'Wedding & Events', end: false },
  { to: PUBLIC_ROUTES.gallery, label: 'Gallery', end: false },
  { to: PUBLIC_ROUTES.about, label: 'About', end: false },
  { to: PUBLIC_ROUTES.contact, label: 'Contact', end: false },
];

export function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [cartBump, setCartBump] = useState(false);
  const barRef = useRef<HTMLDivElement | null>(null);
  const { totalItems, lastAddedAt, openDrawer } = useCart();
  const { businessProfile, heroContent } = useSiteSettings();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!lastAddedAt) return;
    setCartBump(true);
    const id = window.setTimeout(() => setCartBump(false), 320);
    return () => window.clearTimeout(id);
  }, [lastAddedAt]);

  useEffect(() => {
    const el = barRef.current;
    if (!el) return;

    const updateHeight = () => {
      const height = Math.round(el.getBoundingClientRect().height);
      if (height > 0) {
        document.documentElement.style.setProperty('--public-header-height', `${height}px`);
      }
    };

    updateHeight();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateHeight);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateHeight);
    return () => window.removeEventListener('resize', updateHeight);
  }, [heroContent.announcement_text]);

  return (
    <header
      className={`sticky top-0 z-40 w-full border-b bg-[#F7F4EC]/98 backdrop-blur-sm transition-[box-shadow,border-color,background-color] duration-200 ${
        scrolled
          ? 'border-[#C9C3B5] shadow-[0_6px_22px_-12px_rgba(23,75,56,0.18)]'
          : 'border-[#DEDAD0] shadow-none'
      }`}
    >
      <div ref={barRef}>
        {heroContent.announcement_text && (
          <div className="bg-[#174B38] text-[#F7F4EC] text-xs py-2 px-4 text-center tracking-[0.02em]">
            {heroContent.announcement_text}
          </div>
        )}
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 h-16 sm:h-[72px] flex items-center justify-between gap-6 lg:gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <Link
          to={PUBLIC_ROUTES.home}
          className="inline-flex items-center gap-2.5 font-display text-xl sm:text-2xl font-semibold tracking-[0.06em] text-[#174B38] whitespace-nowrap shrink-0"
        >
          {businessProfile.logo_url && (
            <img
              src={businessProfile.logo_url}
              alt=""
              className="h-7 w-7 object-contain shrink-0"
            />
          )}
          <span>{businessProfile.business_name}</span>
        </Link>

        {/* Zone 2: Primary navigation links (Home, Shop, Wedding & Events, Gallery, About, Contact) */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 xl:gap-7"
        >
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `text-sm whitespace-nowrap shrink-0 py-1 border-b transition-colors duration-150 ${
                  isActive
                    ? 'text-[#174B38] border-[#174B38] font-medium'
                    : 'text-[#5C5E56] border-transparent hover:text-[#174B38] hover:border-[#B98272]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={openDrawer}
            aria-label={`Open shopping cart (${totalItems} items)`}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-[#F7F4EC] bg-[#174B38] hover:bg-[#10382A] transition-colors duration-200 whitespace-nowrap shrink-0 min-h-[40px] ${
              cartBump ? 'bf-cart-bump' : ''
            }`}
          >
            <ShoppingBag className="w-4 h-4 stroke-[1.6]" aria-hidden="true" />
            <span className="tabular-nums">Cart{totalItems > 0 ? ` (${totalItems})` : ''}</span>
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 text-[#292B26] border border-[#DEDAD0] bg-[#F7F4EC] hover:bg-[#EFECE2] transition-colors"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-[#DEDAD0] bg-[#F7F4EC] px-5 py-4 bf-menu-in"
        >
          <ul className="flex flex-col divide-y divide-[#DEDAD0]/70">
            {NAV_LINKS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `block py-3.5 text-base min-h-[44px] flex items-center transition-colors ${
                      isActive ? 'text-[#174B38] font-medium' : 'text-[#292B26] hover:text-[#174B38]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
