import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  MessageCircle,
  ShoppingBag,
} from 'lucide-react';
import { PageIntro } from '../../components/common/PageIntro';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';
import { Reveal } from '../../components/common/Reveal';
import { SafeImage } from '../../components/ui/SafeImage';
import { PaymentInstructions } from '../../components/checkout/PaymentInstructions';
import { useCart } from '../../context/CartContext';
import { fetchPublicPaymentMethods } from '../../services/paymentService';
import {
  fetchActiveProductsByIds,
  isProductPurchasable,
} from '../../services/productService';
import { fetchPublicSettingsMap } from '../../services/settingsService';
import type { PaymentMethodKey, Product, PublicPaymentMethod } from '../../types/database';
import { PUBLIC_ROUTES, SITE_CONFIG } from '../../config/siteConfig';
import { formatPKR } from '../../utils/formatters';
import {
  isPrimaryServiceCity,
  PRIMARY_DELIVERY_CITIES,
  validateCheckoutForm,
  type CheckoutFormErrors,
  type CheckoutFormValues,
} from '../../utils/validation';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppOrderUrl,
  ORDER_WHATSAPP_DIGITS,
} from '../../utils/whatsappOrder';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

interface PreparedWhatsAppHandoff {
  url: string;
  message: string;
  grandTotal: number;
  paymentDisplayName: string;
}

function computeConfiguredDeliveryFee(
  deliveryCfg: Record<string, unknown> | undefined,
  city: string
): number {
  if (!deliveryCfg) return 0;
  const cityCharges = deliveryCfg.city_charges;
  if (cityCharges && typeof cityCharges === 'object' && !Array.isArray(cityCharges)) {
    const val = (cityCharges as Record<string, unknown>)[city.trim().toLowerCase()];
    const num = Number(val);
    if (Number.isFinite(num) && num >= 0) return num;
  }
  const fallback = Number(deliveryCfg.default_delivery_charge);
  if (Number.isFinite(fallback) && fallback >= 0) return fallback;
  return 0;
}

export default function Checkout() {
  useDocumentTitle('Checkout');
  const { items, addItem, removeItem, clearCart } = useCart();

  const [methods, setMethods] = useState<PublicPaymentMethod[]>([]);
  const [selectedMethodKey, setSelectedMethodKey] = useState<PaymentMethodKey | null>(null);
  const [deliveryCfg, setDeliveryCfg] = useState<Record<string, unknown> | undefined>(undefined);
  const [verifiedProducts, setVerifiedProducts] = useState<Record<string, Product>>({});
  const [revisionNotices, setRevisionNotices] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [unconfigured, setUnconfigured] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [form, setForm] = useState<CheckoutFormValues>({
    fullName: '',
    mobileNumber: '',
    whatsappNumber: '',
    deliveryAddress: '',
    city: 'Daska',
    deliveryInstructions: '',
  });
  const [whatsappTouched, setWhatsappTouched] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<CheckoutFormErrors>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [handoff, setHandoff] = useState<PreparedWhatsAppHandoff | null>(null);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);

  const initiatingRef = useRef(false);
  const launchLinkRef = useRef<HTMLAnchorElement | null>(null);
  const handoffBannerRef = useRef<HTMLDivElement | null>(null);

  const revalidateCartAgainstDatabase = useCallback(
    async (
      cartSnapshot: typeof items
    ): Promise<{
      changed: boolean;
      notices: string[];
      byId: Record<string, Product>;
      unconfigured?: boolean;
    }> => {
      const ids = cartSnapshot.map((entry) => entry.productId);
      const res = await fetchActiveProductsByIds(ids);

      if (res.unconfigured) {
        setUnconfigured(true);
        return { changed: false, notices: [], byId: {}, unconfigured: true };
      }

      if (res.error || !res.data) {
        throw new Error(res.error || 'Unable to verify product prices and availability.');
      }

      const byId: Record<string, Product> = {};
      for (const product of res.data) {
        byId[product.id] = product;
      }

      const notices: string[] = [];
      let changed = false;

      for (const entry of cartSnapshot) {
        const live = byId[entry.productId];
        if (!live || !isProductPurchasable(live)) {
          removeItem(entry.productId);
          notices.push(
            `"${entry.name}" is no longer available and has been removed from your cart.`
          );
          changed = true;
          continue;
        }

        const livePrice = Number(live.price);
        if (Math.abs(livePrice - entry.price) > 0.001) {
          // Replace unit price cleanly preserving the customer's quantity
          removeItem(entry.productId);
          addItem(
            {
              productId: live.id,
              slug: live.slug,
              name: live.name,
              price: livePrice,
              imageUrl: Array.isArray(live.images) ? live.images[0] ?? null : null,
              isAvailable: true,
            },
            entry.quantity,
            false
          );
          notices.push(
            `The price of "${live.name}" updated from ${formatPKR(entry.price)} to ${formatPKR(livePrice)}. Please review your revised total.`
          );
          changed = true;
        }
      }

      setVerifiedProducts(byId);
      return { changed, notices, byId, unconfigured: false };
    },
    [addItem, removeItem]
  );

  // Initial load: enabled payment methods, optional delivery charges, and live cart validation
  useEffect(() => {
    let active = true;
    async function bootstrapCheckout() {
      setLoading(true);
      setLoadError(null);

      try {
        const [methodsRes, settingsRes] = await Promise.all([
          fetchPublicPaymentMethods(),
          fetchPublicSettingsMap(),
        ]);

        if (!active) return;

        if (methodsRes.unconfigured || settingsRes.unconfigured) {
          setUnconfigured(true);
          setLoading(false);
          return;
        }

        if (methodsRes.error) {
          setLoadError(methodsRes.error);
          setLoading(false);
          return;
        }

        const enabledMethods = methodsRes.data ?? [];
        setMethods(enabledMethods);
        setSelectedMethodKey((prev) => {
          if (prev && enabledMethods.some((m) => m.payment_method === prev)) return prev;
          return enabledMethods[0]?.payment_method ?? null;
        });

        setDeliveryCfg(settingsRes.data?.delivery_info);

        if (items.length > 0) {
          const check = await revalidateCartAgainstDatabase(items);
          if (active && check.notices.length > 0) {
            setRevisionNotices(check.notices);
          }
        }
      } catch (err) {
        if (active) {
          setLoadError(
            err instanceof Error ? err.message : 'Unable to prepare checkout right now.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void bootstrapCheckout();
    return () => {
      active = false;
    };
    // Run once on checkout entry; live revalidation also runs when clicking Send Order on WhatsApp.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedMethod = useMemo(
    () => methods.find((m) => m.payment_method === selectedMethodKey) ?? null,
    [methods, selectedMethodKey]
  );

  // Live preview uses verified Supabase product prices whenever loaded
  const pricedLines = useMemo(() => {
    return items.map((entry) => {
      const live = verifiedProducts[entry.productId];
      const unitPrice = live ? Number(live.price) : entry.price;
      return {
        ...entry,
        unitPrice,
        lineTotal: unitPrice * entry.quantity,
      };
    });
  }, [items, verifiedProducts]);

  const cartSubtotal = useMemo(
    () => pricedLines.reduce((sum, line) => sum + line.lineTotal, 0),
    [pricedLines]
  );

  const deliveryCharges = useMemo(
    () => computeConfiguredDeliveryFee(deliveryCfg, form.city),
    [deliveryCfg, form.city]
  );

  const finalTotal = cartSubtotal + deliveryCharges;
  const isOutsidePrimaryCity =
    form.city.trim().length >= 2 && !isPrimaryServiceCity(form.city);

  function updateField<K extends keyof CheckoutFormValues>(key: K, value: CheckoutFormValues[K]) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'mobileNumber' && !whatsappTouched) {
        next.whatsappNumber = value;
      }
      return next;
    });
    if (key === 'whatsappNumber') {
      setWhatsappTouched(true);
    }
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    }
    if (handoff) {
      setHandoff(null);
    }
  }

  function handleSelectPaymentMethod(key: PaymentMethodKey) {
    setSelectedMethodKey(key);
    if (actionError) {
      setActionError(null);
    }
    if (handoff) {
      setHandoff(null);
    }
  }

  async function handleCopy(text: string, target: 'phone' | 'message') {
    try {
      await navigator.clipboard.writeText(text);
      if (target === 'phone') {
        setCopiedPhone(true);
        window.setTimeout(() => setCopiedPhone(false), 1800);
      } else {
        setCopiedMessage(true);
        window.setTimeout(() => setCopiedMessage(false), 1800);
      }
    } catch {
      // Clipboard may be restricted in non-HTTPS contexts; visible text remains selectable.
    }
  }

  async function handleSendOnWhatsApp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (initiatingRef.current) return;

    setActionError(null);
    setRevisionNotices([]);

    if (items.length === 0) {
      setActionError('Your cart is empty. Please add a product before checking out.');
      return;
    }

    const errors = validateCheckoutForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setHandoff(null);
      return;
    }

    if (!selectedMethod) {
      setActionError('Please select a payment method.');
      setHandoff(null);
      return;
    }

    initiatingRef.current = true;
    setPreparing(true);

    try {
      // Revalidate live product availability and prices before preparing the WhatsApp order message
      const recheck = await revalidateCartAgainstDatabase(items);
      if (recheck.unconfigured) {
        setActionError(
          'Unable to verify live product prices right now. Please try again shortly.'
        );
        return;
      }

      if (recheck.changed) {
        setRevisionNotices(recheck.notices);
        setHandoff(null);
        setActionError(
          'Your cart was updated to reflect current availability or pricing. Please review your order summary and click "Send Order on WhatsApp" again.'
        );
        return;
      }

      const verifiedLines = items.map((entry) => {
        const live = recheck.byId[entry.productId];
        const unitPrice = live ? Number(live.price) : entry.price;
        return {
          productId: entry.productId,
          name: live?.name ?? entry.name,
          quantity: entry.quantity,
          unitPrice,
          lineTotal: unitPrice * entry.quantity,
        };
      });

      const verifiedSubtotal = verifiedLines.reduce((sum, line) => sum + line.lineTotal, 0);
      const verifiedDeliveryFee = computeConfiguredDeliveryFee(deliveryCfg, form.city);
      const verifiedGrandTotal = verifiedSubtotal + verifiedDeliveryFee;

      const message = buildWhatsAppOrderMessage({
        customerName: form.fullName,
        customerPhone: form.mobileNumber,
        whatsappNumber: form.whatsappNumber.trim() || form.mobileNumber,
        deliveryAddress: form.deliveryAddress,
        city: form.city,
        deliveryInstructions: form.deliveryInstructions,
        orderDate: new Date(),
        items: verifiedLines,
        subtotal: verifiedSubtotal,
        deliveryCharges: verifiedDeliveryFee,
        grandTotal: verifiedGrandTotal,
        paymentMethod: selectedMethod,
      });

      const url = buildWhatsAppOrderUrl(message);

      // Verify the anchor launch element is mounted and trigger WhatsApp before clearing the cart.
      const linkEl = launchLinkRef.current;
      if (!linkEl) {
        setActionError(
          'Unable to open WhatsApp right now. Please try again. Your cart has not been cleared.'
        );
        return;
      }

      linkEl.href = url;
      linkEl.click();

      // Clear cart immediately after the WhatsApp open action succeeds.
      clearCart();
      setHandoff({
        url,
        message,
        grandTotal: verifiedGrandTotal,
        paymentDisplayName: selectedMethod.display_name,
      });

      window.requestAnimationFrame(() => {
        handoffBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Unable to open WhatsApp right now. Your cart has been preserved — please try again.'
      );
    } finally {
      window.setTimeout(() => {
        initiatingRef.current = false;
        setPreparing(false);
      }, 800);
    }
  }

  // Empty Cart Guard — never render an empty checkout form unless displaying the WhatsApp handoff notice
  if (!loading && items.length === 0 && !handoff) {
    return (
      <div className="bg-[#F7F4EC] text-[#292B26]">
        <PageIntro
          eyebrow="WhatsApp Ordering"
          title="Checkout"
          description="Complete your delivery details and prepare your order request for WhatsApp."
        />
        <div className="max-w-3xl mx-auto px-5 sm:px-8 py-16">
          <Reveal className="border border-[#DEDAD0] bg-white p-10 sm:p-14 text-center space-y-5">
            <ShoppingBag
              className="w-8 h-8 text-[#174B38]/50 mx-auto stroke-[1.4]"
              aria-hidden="true"
            />
            <h2 className="font-display text-3xl text-[#292B26]">Your cart is empty</h2>
            <p className="text-sm text-[#5C5E56] max-w-md mx-auto">
              Add at least one bouquet, gift box, or floral arrangement before proceeding to
              checkout.
            </p>
            <Link
              to={PUBLIC_ROUTES.shop}
              className="inline-flex items-center justify-center px-6 py-3 text-sm font-medium text-[#F7F4EC] bg-[#174B38] hover:bg-[#10382A] transition-colors min-h-[44px]"
            >
              Return to Shop
            </Link>
          </Reveal>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F7F4EC] text-[#292B26]">
      {/* Hidden anchor used to launch WhatsApp cleanly without window.open */}
      <a
        ref={launchLinkRef}
        href={handoff?.url ?? '#'}
        target="_blank"
        rel="noopener noreferrer"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
      >
        Open WhatsApp with order details
      </a>

      <PageIntro
        eyebrow="WhatsApp Ordering"
        title="Checkout"
        description="Enter your delivery details and choose your payment method. Your complete order message will open in WhatsApp for you to send directly to our team."
      />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-10 sm:py-14 space-y-8">
        {unconfigured && (
          <SupabaseNotice
            title="Supabase Connection Required"
            message="Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to load live catalog prices and payment settings."
          />
        )}

        {loadError && (
          <SupabaseNotice title="Unable to Load Checkout" message={loadError} variant="error" />
        )}

        {revisionNotices.length > 0 && (
          <div
            role="alert"
            className="border border-[#B98272] bg-[#FBF6F4] p-5 space-y-2 text-sm text-[#292B26]"
          >
            <div className="flex items-center gap-2 font-medium text-[#9B6758]">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Your Cart Was Updated</span>
            </div>
            <ul className="list-disc pl-6 space-y-1 text-xs sm:text-sm text-[#5C5E56]">
              {revisionNotices.map((notice) => (
                <li key={notice}>{notice}</li>
              ))}
            </ul>
          </div>
        )}

        {handoff && (
          <Reveal>
          <div
            ref={handoffBannerRef}
            role="status"
            aria-live="polite"
            className="border border-[#174B38] bg-[#DCE6D9]/45 p-6 sm:p-8 space-y-5"
          >
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-[#174B38]">
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Action Required in WhatsApp</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl text-[#292B26]">
                WhatsApp Opened with Your Order Details
              </h2>
              <p className="text-sm text-[#292B26] leading-relaxed max-w-3xl">
                WhatsApp will open with your order details. Please press Send in WhatsApp to submit
                your order.
              </p>
              <p className="text-xs text-[#5C5E56] leading-relaxed max-w-3xl">
                Prepared request summary: {formatPKR(handoff.grandTotal)} ·{' '}
                {handoff.paymentDisplayName}. Orders are not stored on the website, and we cannot
                detect whether the message was actually sent inside WhatsApp. Your cart has been
                cleared.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={handoff.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-[#F7F4EC] bg-[#174B38] hover:bg-[#10382A] transition-colors min-h-[44px]"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Open WhatsApp Again</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => void handleCopy(handoff.message, 'message')}
                className="inline-flex items-center gap-2 px-4 py-3 text-xs font-medium border border-[#174B38]/35 bg-white text-[#174B38] hover:border-[#174B38] transition-colors min-h-[44px]"
              >
                {copiedMessage ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Message Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy Order Message</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleCopy(ORDER_WHATSAPP_DIGITS, 'phone')}
                className="inline-flex items-center gap-2 px-4 py-3 text-xs font-medium border border-[#DEDAD0] bg-white text-[#292B26] hover:border-[#174B38] transition-colors min-h-[44px]"
              >
                {copiedPhone ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#174B38]" aria-hidden="true" />
                    <span>Number Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="font-mono">{SITE_CONFIG.primaryWhatsApp}</span>
                  </>
                )}
              </button>

              <Link
                to={PUBLIC_ROUTES.shop}
                className="inline-flex items-center px-2 py-2 text-sm font-medium text-[#174B38] border-b border-[#B98272] hover:text-[#10382A]"
              >
                Continue Shopping
              </Link>
            </div>

            <details className="border border-[#174B38]/20 bg-white/80 p-4">
              <summary className="cursor-pointer text-xs font-medium text-[#174B38] select-none">
                Preview prepared WhatsApp message
              </summary>
              <pre className="mt-3 whitespace-pre-wrap break-words font-mono text-xs text-[#292B26] leading-relaxed">
                {handoff.message}
              </pre>
            </details>
          </div>
          </Reveal>
        )}

        {!handoff && loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
            <div className="lg:col-span-7 space-y-6">
              <div className="h-96 bg-white border border-[#DEDAD0]" />
              <div className="h-64 bg-white border border-[#DEDAD0]" />
            </div>
            <div className="lg:col-span-5 h-80 bg-white border border-[#DEDAD0]" />
          </div>
        ) : !handoff ? (
          <form
            onSubmit={handleSendOnWhatsApp}
            noValidate
            className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
          >
            {/* Left Column: Customer Info + Manual Payment Methods */}
            <div className="lg:col-span-7 space-y-8">
              {/* Section A: Customer Information */}
              <Reveal>
              <section className="border border-[#DEDAD0] bg-white p-6 sm:p-8 space-y-6">
                <div className="border-b border-[#DEDAD0] pb-4">
                  <h2 className="font-display text-2xl sm:text-3xl text-[#292B26]">
                    Customer &amp; Delivery Details
                  </h2>
                  <p className="text-xs text-[#5C5E56] mt-1">
                    Primary delivery areas: {PRIMARY_DELIVERY_CITIES.join(', ')}.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="sm:col-span-2 space-y-1.5">
                    <label
                      htmlFor="checkout-name"
                      className="block text-sm font-medium text-[#292B26]"
                    >
                      Full Name <span className="text-[#9B6758]">*</span>
                    </label>
                    <input
                      id="checkout-name"
                      type="text"
                      required
                      maxLength={120}
                      autoComplete="name"
                      value={form.fullName}
                      onChange={(e) => updateField('fullName', e.target.value)}
                      placeholder="e.g., Ayesha Khan"
                      className="w-full h-11 px-3.5 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                    />
                    {fieldErrors.fullName && (
                      <p className="text-xs text-[#9B6758]">{fieldErrors.fullName}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="checkout-mobile"
                      className="block text-sm font-medium text-[#292B26]"
                    >
                      Mobile Number <span className="text-[#9B6758]">*</span>
                    </label>
                    <input
                      id="checkout-mobile"
                      type="tel"
                      required
                      autoComplete="tel"
                      value={form.mobileNumber}
                      onChange={(e) => updateField('mobileNumber', e.target.value)}
                      placeholder="0306 1065700"
                      className="w-full h-11 px-3.5 text-sm bg-white border border-[#DEDAD0] text-[#292B26] font-mono focus:border-[#174B38] focus:outline-none"
                    />
                    {fieldErrors.mobileNumber && (
                      <p className="text-xs text-[#9B6758]">{fieldErrors.mobileNumber}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="checkout-whatsapp"
                      className="block text-sm font-medium text-[#292B26]"
                    >
                      WhatsApp Number <span className="text-[#9B6758]">*</span>
                    </label>
                    <input
                      id="checkout-whatsapp"
                      type="tel"
                      required
                      value={form.whatsappNumber}
                      onChange={(e) => updateField('whatsappNumber', e.target.value)}
                      placeholder="0306 1065700"
                      className="w-full h-11 px-3.5 text-sm bg-white border border-[#DEDAD0] text-[#292B26] font-mono focus:border-[#174B38] focus:outline-none"
                    />
                    {fieldErrors.whatsappNumber && (
                      <p className="text-xs text-[#9B6758]">{fieldErrors.whatsappNumber}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <label
                      htmlFor="checkout-city"
                      className="block text-sm font-medium text-[#292B26]"
                    >
                      City <span className="text-[#9B6758]">*</span>
                    </label>
                    <div className="flex flex-wrap gap-2 pb-1">
                      {PRIMARY_DELIVERY_CITIES.map((cityOption) => (
                        <button
                          key={cityOption}
                          type="button"
                          onClick={() => updateField('city', cityOption)}
                          className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                            form.city.trim().toLowerCase() === cityOption.toLowerCase()
                              ? 'bg-[#174B38] text-[#F7F4EC]'
                              : 'bg-[#EFECE2] text-[#292B26] hover:bg-[#DCE6D9]'
                          }`}
                        >
                          {cityOption}
                        </button>
                      ))}
                    </div>
                    <input
                      id="checkout-city"
                      type="text"
                      required
                      maxLength={80}
                      value={form.city}
                      onChange={(e) => updateField('city', e.target.value)}
                      placeholder="Enter your city"
                      className="w-full h-11 px-3.5 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                    />
                    {isOutsidePrimaryCity && (
                      <p className="text-xs text-[#9B6758]">
                        This city is outside our primary service areas (Daska, Sialkot,
                        Gujranwala). Our team will confirm delivery availability on WhatsApp.
                      </p>
                    )}
                    {fieldErrors.city && (
                      <p className="text-xs text-[#9B6758]">{fieldErrors.city}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <label
                      htmlFor="checkout-address"
                      className="block text-sm font-medium text-[#292B26]"
                    >
                      Complete Delivery Address <span className="text-[#9B6758]">*</span>
                    </label>
                    <textarea
                      id="checkout-address"
                      rows={3}
                      required
                      maxLength={300}
                      autoComplete="street-address"
                      value={form.deliveryAddress}
                      onChange={(e) => updateField('deliveryAddress', e.target.value)}
                      placeholder="House / street number, mohalla, nearest landmark"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                    />
                    {fieldErrors.deliveryAddress && (
                      <p className="text-xs text-[#9B6758]">{fieldErrors.deliveryAddress}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <label
                      htmlFor="checkout-instructions"
                      className="block text-sm font-medium text-[#292B26]"
                    >
                      Delivery Instructions{' '}
                      <span className="text-[#5C5E56] font-normal">(optional)</span>
                    </label>
                    <textarea
                      id="checkout-instructions"
                      rows={2}
                      maxLength={500}
                      value={form.deliveryInstructions}
                      onChange={(e) => updateField('deliveryInstructions', e.target.value)}
                      placeholder="Preferred delivery timing, recipient note, or greeting card message"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                    />
                    {fieldErrors.deliveryInstructions && (
                      <p className="text-xs text-[#9B6758]">{fieldErrors.deliveryInstructions}</p>
                    )}
                  </div>
                </div>
              </section>
              </Reveal>

              {/* Section B: Manual Payment Methods */}
              <Reveal delay={1}>
              <section className="border border-[#DEDAD0] bg-white p-6 sm:p-8 space-y-5">
                <div className="border-b border-[#DEDAD0] pb-4">
                  <h2 className="font-display text-2xl sm:text-3xl text-[#292B26]">
                    Payment Method
                  </h2>
                  <p className="text-xs text-[#5C5E56] mt-1">
                    Select how you would like to pay. Only the selected method&apos;s instructions
                    will be included in your WhatsApp order message.
                  </p>
                </div>

                {methods.length === 0 ? (
                  <p className="text-sm text-[#9B6758]">
                    No payment methods are currently enabled. Please contact us on WhatsApp at{' '}
                    <span className="font-mono">{SITE_CONFIG.primaryWhatsApp}</span> to place your
                    order.
                  </p>
                ) : (
                  <div role="radiogroup" aria-label="Payment method" className="space-y-3">
                    {methods.map((method) => {
                      const isSelected = method.payment_method === selectedMethodKey;
                      return (
                        <div
                          key={method.payment_method}
                          className={`border transition-colors ${
                            isSelected
                              ? 'border-[#174B38] bg-[#F7F4EC]/40'
                              : 'border-[#DEDAD0] bg-white hover:border-[#B98272]'
                          }`}
                        >
                          <label className="flex items-center gap-3.5 p-4 cursor-pointer select-none min-h-[52px]">
                            <input
                              type="radio"
                              name="payment_method"
                              value={method.payment_method}
                              checked={isSelected}
                              onChange={() => handleSelectPaymentMethod(method.payment_method)}
                              className="w-4 h-4 accent-[#174B38] shrink-0"
                            />
                            <span className="text-sm font-medium text-[#292B26]">
                              {method.display_name}
                            </span>
                          </label>

                          {isSelected && (
                            <div className="px-4 pb-5 pt-1 pl-11 border-t border-[#DEDAD0]/70">
                              <PaymentInstructions method={method} />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
              </Reveal>
            </div>

            {/* Right Column: Order Summary + Send on WhatsApp */}
            <aside className="lg:col-span-5 lg:sticky lg:top-24 border border-[#DEDAD0] bg-white p-6 sm:p-8">
              <Reveal delay={1} className="space-y-6">
              <div className="border-b border-[#DEDAD0] pb-4 flex items-center justify-between gap-2">
                <h2 className="font-display text-2xl sm:text-3xl text-[#292B26]">Order Summary</h2>
                <Link
                  to={PUBLIC_ROUTES.cart}
                  className="text-xs font-medium text-[#174B38] hover:underline"
                >
                  Edit Cart
                </Link>
              </div>

              <ul className="divide-y divide-[#DEDAD0]/70 max-h-[340px] overflow-y-auto pr-1">
                {pricedLines.map((line) => (
                  <li key={line.productId} className="py-3.5 flex items-center gap-3.5">
                    <div className="w-16 h-14 shrink-0 bg-[#EFECE2] border border-[#DEDAD0] overflow-hidden">
                      <SafeImage
                        src={line.imageUrl}
                        alt={line.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#292B26] truncate">{line.name}</p>
                      <p className="text-xs text-[#5C5E56] tabular-nums">
                        Qty {line.quantity} × {formatPKR(line.unitPrice)}
                      </p>
                    </div>
                    <span className="text-sm font-medium text-[#174B38] tabular-nums shrink-0">
                      {formatPKR(line.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="border-t border-[#DEDAD0] pt-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[#5C5E56]">Subtotal</span>
                  <span className="text-[#292B26] tabular-nums">{formatPKR(cartSubtotal)}</span>
                </div>
                {deliveryCharges > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-[#5C5E56]">Delivery Charges</span>
                    <span className="text-[#292B26] tabular-nums">
                      {formatPKR(deliveryCharges)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-3 border-t border-[#DEDAD0] text-base font-semibold">
                  <span className="text-[#292B26]">Grand Total</span>
                  <span className="text-[#174B38] tabular-nums">{formatPKR(finalTotal)}</span>
                </div>
              </div>

              {actionError && (
                <SupabaseNotice
                  title="Unable to Prepare WhatsApp Order"
                  message={actionError}
                  variant="error"
                />
              )}

              <button
                type="submit"
                disabled={
                  preparing ||
                  unconfigured ||
                  items.length === 0 ||
                  methods.length === 0 ||
                  !selectedMethod
                }
                className="w-full h-12 inline-flex items-center justify-center gap-2.5 px-6 text-sm font-medium text-[#F7F4EC] bg-[#174B38] hover:bg-[#10382A] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {preparing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Preparing WhatsApp Order…</span>
                  </>
                ) : (
                  <>
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Send Order on WhatsApp</span>
                  </>
                )}
              </button>

              <p className="text-[11px] text-[#5C5E56] leading-relaxed">
                WhatsApp will open with your order details. Please press Send in WhatsApp to submit
                your order. Once WhatsApp opens, your cart will be cleared automatically. Note that
                the website cannot detect whether you press Send inside WhatsApp.
              </p>

              <div className="pt-1 text-center">
                <Link
                  to={PUBLIC_ROUTES.shop}
                  className="text-xs font-medium text-[#174B38] hover:underline"
                >
                  Continue Shopping
                </Link>
              </div>
              </Reveal>
            </aside>
          </form>
        ) : null}
      </div>
    </div>
  );
}
