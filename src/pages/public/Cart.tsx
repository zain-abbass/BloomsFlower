import { Link } from 'react-router-dom';
import { MessageCircle, Minus, Plus, Trash2 } from 'lucide-react';
import { PageIntro } from '../../components/common/PageIntro';
import { SafeImage } from '../../components/ui/SafeImage';
import { Reveal } from '../../components/common/Reveal';
import { useCart } from '../../context/CartContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { PUBLIC_ROUTES } from '../../config/siteConfig';
import { buildWhatsAppUrl, formatPKR } from '../../utils/formatters';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

export default function Cart() {
  useDocumentTitle('Shopping Cart');
  const { items, totalItems, subtotal, updateQuantity, removeItem, clearCart } = useCart();
  const { contactInfo, businessProfile } = useSiteSettings();

  return (
    <div className="bg-[#F7F4EC] text-[#292B26]">
      <PageIntro
        eyebrow="Your Selection"
        title="Shopping Cart"
        description="Review your chosen floral arrangements, quantities, and subtotals before proceeding to checkout."
      />

      <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-10 py-12 sm:py-16">
        {items.length === 0 ? (
          <Reveal className="border border-[#DEDAD0] bg-white p-10 sm:p-14 text-center space-y-5">
            <h2 className="font-display text-3xl text-[#292B26]">Your cart is empty</h2>
            <p className="text-sm text-[#5C5E56] max-w-md mx-auto">
              Browse our fresh bouquets, chocolate &amp; gift boxes, bridal floral jewelry, and car
              decor packages to add items to your cart.
            </p>
            <Link
              to={PUBLIC_ROUTES.shop}
              className="inline-flex items-center justify-center px-6 py-3 text-sm font-medium text-[#F7F4EC] bg-[#174B38] hover:bg-[#10382A] transition-colors min-h-[44px]"
            >
              Explore Shop
            </Link>
          </Reveal>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex items-center justify-between text-xs text-[#5C5E56]">
                <span className="tabular-nums">
                  {totalItems} {totalItems === 1 ? 'item' : 'items'} in cart
                </span>
                <button
                  type="button"
                  onClick={clearCart}
                  className="font-medium text-[#9B6758] hover:underline"
                >
                  Clear Cart
                </button>
              </div>

              <div className="divide-y divide-[#DEDAD0] border-y border-[#DEDAD0] bg-white">
                {items.map((item, idx) => (
                  <Reveal
                    key={item.productId}
                    delay={(Math.min(idx, 4) as 0 | 1 | 2 | 3 | 4)}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:items-center"
                  >
                    <Link
                      to={PUBLIC_ROUTES.product(item.slug)}
                      className="w-24 h-20 shrink-0 bg-[#EFECE2] border border-[#DEDAD0] overflow-hidden"
                    >
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </Link>

                    <div className="flex-1 min-w-0 space-y-1">
                      <Link
                        to={PUBLIC_ROUTES.product(item.slug)}
                        className="font-display text-xl text-[#292B26] hover:text-[#174B38] block truncate"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs text-[#5C5E56] tabular-nums">
                        Unit price: {formatPKR(item.price)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-5">
                      <div className="inline-flex items-center border border-[#DEDAD0] bg-[#F7F4EC]">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${item.name}`}
                          onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                          className="w-9 h-9 inline-flex items-center justify-center hover:bg-[#EFECE2] transition-colors"
                        >
                          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <span className="w-9 text-center text-sm font-medium tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${item.name}`}
                          onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                          className="w-9 h-9 inline-flex items-center justify-center hover:bg-[#EFECE2] transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="text-right min-w-[84px]">
                        <p className="text-sm font-semibold text-[#174B38] tabular-nums">
                          {formatPKR(item.price * item.quantity)}
                        </p>
                      </div>

                      <button
                        type="button"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => removeItem(item.productId)}
                        className="p-2 text-[#5C5E56] hover:text-[#9B6758] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>

            <aside className="lg:col-span-4 border border-[#DEDAD0] bg-white p-6 h-fit">
              <Reveal delay={1} className="space-y-5">
              <h2 className="font-display text-2xl text-[#292B26]">Order Summary</h2>
              <div className="space-y-2.5 text-sm border-b border-[#DEDAD0] pb-4">
                <div className="flex items-center justify-between">
                  <span className="text-[#5C5E56]">Total Quantity</span>
                  <span className="font-medium text-[#292B26] tabular-nums">{totalItems}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#5C5E56]">Subtotal</span>
                  <span className="font-semibold text-[#174B38] tabular-nums">
                    {formatPKR(subtotal)}
                  </span>
                </div>
              </div>
              <p className="text-xs text-[#5C5E56] leading-relaxed">
                Final prices and item availability are revalidated against live Supabase inventory
                at checkout. Delivery covers {contactInfo.service_areas.join(', ')}.
              </p>
              <Link
                to={PUBLIC_ROUTES.checkout}
                className="w-full inline-flex items-center justify-center px-5 py-3 text-sm font-medium text-[#F7F4EC] bg-[#174B38] hover:bg-[#10382A] transition-colors min-h-[44px]"
              >
                Proceed to Checkout
              </Link>
              <a
                href={buildWhatsAppUrl(
                  contactInfo.whatsapp_digits,
                  [
                    `Assalam-o-Alaikum ${businessProfile.business_name},`,
                    'I have a question about the items in my cart before checking out:',
                    ...items.map((item) => `- ${item.name} x ${item.quantity}`),
                  ].join('\n')
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#DEDAD0] text-[#174B38] hover:border-[#174B38] transition-colors min-h-[40px]"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Need help? Ask on WhatsApp</span>
              </a>
              <Link
                to={PUBLIC_ROUTES.shop}
                className="block text-center text-xs font-medium text-[#174B38] hover:underline"
              >
                Continue Shopping
              </Link>
              </Reveal>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
