import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { PUBLIC_ROUTES } from '../../config/siteConfig';
import { useCart } from '../../context/CartContext';
import { formatPKR } from '../../utils/formatters';
import { SafeImage } from '../ui/SafeImage';

export function CartDrawer() {
  const {
    items,
    totalItems,
    subtotal,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
  } = useCart();

  const [rendered, setRendered] = useState(isDrawerOpen);

  useEffect(() => {
    if (isDrawerOpen) {
      setRendered(true);
      return;
    }
    const timer = window.setTimeout(() => setRendered(false), 200);
    return () => window.clearTimeout(timer);
  }, [isDrawerOpen]);

  useEffect(() => {
    if (!isDrawerOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeDrawer();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDrawerOpen, closeDrawer]);

  if (!rendered) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={closeDrawer}
        className={`fixed inset-0 bg-[#292B26]/45 backdrop-blur-[1px] ${
          isDrawerOpen ? 'bf-backdrop-in' : 'bf-backdrop-out pointer-events-none'
        }`}
      />

      {/* Slide-over Panel */}
      <aside
        className={`relative z-10 w-full max-w-md h-full bg-[#F7F4EC] text-[#292B26] border-l border-[#DEDAD0] shadow-2xl flex flex-col ${
          isDrawerOpen ? 'bf-drawer-in' : 'bf-drawer-out'
        }`}
      >
        <div className="h-16 px-5 sm:px-6 border-b border-[#DEDAD0] bg-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#174B38] stroke-[1.7]" aria-hidden="true" />
            <h2 className="font-display text-2xl font-medium text-[#292B26]">
              Your Cart
            </h2>
            <span className="text-xs text-[#5C5E56] tabular-nums">({totalItems})</span>
          </div>

          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close shopping cart"
            className="w-10 h-10 inline-flex items-center justify-center text-[#292B26] hover:bg-[#EFECE2] transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4 bf-hero-enter">
              <ShoppingBag className="w-8 h-8 text-[#174B38]/40 stroke-[1.3]" aria-hidden="true" />
              <div className="space-y-1.5">
                <p className="font-display text-2xl text-[#292B26]">Your cart is empty</p>
                <p className="text-sm text-[#5C5E56] max-w-xs">
                  Add fresh bouquets, chocolate boxes, or bridal floral jewelry to get started.
                </p>
              </div>
              <Link
                to={PUBLIC_ROUTES.shop}
                onClick={closeDrawer}
                className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-[#F7F4EC] bg-[#174B38] hover:bg-[#10382A] transition-colors min-h-[42px]"
              >
                Explore Collection
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#DEDAD0]">
              {items.map((item) => (
                <li key={item.productId} className="py-4 flex gap-4">
                  <Link
                    to={PUBLIC_ROUTES.product(item.slug)}
                    onClick={closeDrawer}
                    className="w-20 h-16 shrink-0 bg-[#EFECE2] overflow-hidden border border-[#DEDAD0]"
                  >
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={PUBLIC_ROUTES.product(item.slug)}
                        onClick={closeDrawer}
                        className="font-display text-lg font-medium text-[#292B26] hover:text-[#174B38] leading-snug line-clamp-2"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        aria-label={`Remove ${item.name}`}
                        className="p-1 text-[#5C5E56] hover:text-[#9B6758] shrink-0"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center border border-[#DEDAD0] bg-white">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="w-8 h-8 inline-flex items-center justify-center hover:bg-[#EFECE2] transition-colors"
                        >
                          <Minus className="w-3 h-3" aria-hidden="true" />
                        </button>
                        <span className="w-8 text-center text-xs font-medium tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="w-8 h-8 inline-flex items-center justify-center hover:bg-[#EFECE2] transition-colors"
                        >
                          <Plus className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>

                      <span className="text-sm font-medium text-[#174B38] tabular-nums">
                        {formatPKR(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer Totals & Actions */}
        {items.length > 0 && (
          <div className="border-t border-[#DEDAD0] bg-white p-5 sm:p-6 space-y-4 shrink-0">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#5C5E56]">Subtotal ({totalItems} items)</span>
              <span className="text-base font-semibold text-[#292B26] tabular-nums">
                {formatPKR(subtotal)}
              </span>
            </div>
            <p className="text-[11px] text-[#5C5E56] leading-relaxed">
              Prices and availability are revalidated against live inventory before order
              confirmation. Delivery covers Daska, Sialkot &amp; Gujranwala.
            </p>
            <div className="flex flex-col gap-2.5">
              <Link
                to={PUBLIC_ROUTES.checkout}
                onClick={closeDrawer}
                className="w-full inline-flex items-center justify-center px-5 py-3 text-sm font-medium text-[#F7F4EC] bg-[#174B38] hover:bg-[#10382A] transition-colors min-h-[44px]"
              >
                Checkout
              </Link>
              <Link
                to={PUBLIC_ROUTES.cart}
                onClick={closeDrawer}
                className="w-full inline-flex items-center justify-center px-5 py-2.5 text-xs font-medium border border-[#DEDAD0] text-[#292B26] hover:border-[#174B38] hover:text-[#174B38] transition-colors min-h-[40px]"
              >
                View Full Cart
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
