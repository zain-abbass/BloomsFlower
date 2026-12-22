import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Gift, MessageCircle, Minus, Plus, ShoppingBag, Truck, Video } from 'lucide-react';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';
import { Reveal } from '../../components/common/Reveal';
import { SafeImage } from '../../components/ui/SafeImage';
import { ProductCard } from '../../components/shop/ProductCard';
import { fetchActiveCategories } from '../../services/categoryService';
import {
  fetchProductBySlug,
  fetchRelatedProducts,
  hasValidCompareAtPrice,
  isProductPurchasable,
} from '../../services/productService';
import type { Category, Product } from '../../types/database';
import { PUBLIC_ROUTES } from '../../config/siteConfig';
import { useCart } from '../../context/CartContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { buildWhatsAppUrl, formatPKR } from '../../utils/formatters';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

const STOCK_LABELS: Record<Product['stock_status'], string> = {
  in_stock: 'In Stock — Ready for preparation',
  low_stock: 'Limited Stock Available',
  made_to_order: 'Made to Order — Crafted fresh upon request',
  out_of_stock: 'Currently Out of Stock',
};

export default function ProductDetails() {
  const { slug } = useParams<{ slug: string }>();
  const { addItem } = useCart();
  const { contactInfo, businessProfile } = useSiteSettings();

  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [inquiryNote, setInquiryNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [unconfigured, setUnconfigured] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useDocumentTitle(product?.name ?? 'Product Details');

  useEffect(() => {
    if (!product) return;
    const desc =
      product.short_description?.trim() ||
      product.description?.trim().slice(0, 155) ||
      `${product.name} — Fresh flowers and gifts from ${businessProfile.business_name}, ${contactInfo.city}.`;
    const canonicalUrl = `${window.location.origin}${PUBLIC_ROUTES.product(product.slug)}`;

    const setMeta = (attr: 'name' | 'property', key: string, content: string) => {
      if (!content) return;
      let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    setMeta('name', 'description', desc);
    setMeta('name', 'robots', 'index, follow');
    setMeta('property', 'og:title', `${product.name} | ${businessProfile.business_name}`);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:url', canonicalUrl);
    setMeta('name', 'twitter:title', `${product.name} | ${businessProfile.business_name}`);
    setMeta('name', 'twitter:description', desc);
    if (product.images?.[0]) {
      setMeta('property', 'og:image', product.images[0]);
      setMeta('name', 'twitter:image', product.images[0]);
    }

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);

    // Inject verified Product + BreadcrumbList JSON-LD (no invented ratings or reviews)
    const scriptId = 'blooms-product-jsonld';
    const existingScript = document.getElementById(scriptId);
    if (existingScript) existingScript.remove();

    const jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Product',
          name: product.name,
          description: desc,
          url: canonicalUrl,
          ...(product.images?.length ? { image: product.images } : {}),
          brand: {
            '@type': 'Brand',
            name: businessProfile.business_name,
          },
          offers: {
            '@type': 'Offer',
            url: canonicalUrl,
            priceCurrency: 'PKR',
            price: Number(product.price),
            availability: isProductPurchasable(product)
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'Home',
              item: `${window.location.origin}${PUBLIC_ROUTES.home}`,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Shop',
              item: `${window.location.origin}${PUBLIC_ROUTES.shop}`,
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: product.name,
              item: canonicalUrl,
            },
          ],
        },
      ],
    };

    const script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(jsonLd);
    document.head.appendChild(script);

    return () => {
      const cleanup = document.getElementById(scriptId);
      if (cleanup) cleanup.remove();
    };
  }, [product, businessProfile.business_name, contactInfo.city]);

  useEffect(() => {
    let active = true;

    async function load() {
      if (!slug) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      setSelectedImageIndex(0);
      setQuantity(1);

      const [prodRes, catRes] = await Promise.all([
        fetchProductBySlug(slug),
        fetchActiveCategories(),
      ]);

      if (!active) return;

      if (prodRes.unconfigured || catRes.unconfigured) {
        setUnconfigured(true);
        setLoading(false);
        return;
      }

      if (prodRes.error) {
        setError(prodRes.error);
        setLoading(false);
        return;
      }

      const loadedProduct = prodRes.data;
      setProduct(loadedProduct);
      setCategories(catRes.data ?? []);

      if (loadedProduct) {
        const relRes = await fetchRelatedProducts(
          loadedProduct.category_id,
          loadedProduct.id,
          4
        );
        if (active && !relRes.error) {
          setRelatedProducts(relRes.data ?? []);
        }
      } else {
        setRelatedProducts([]);
      }

      setLoading(false);
    }

    void load();
    return () => {
      active = false;
    };
  }, [slug]);

  const categoryMap = new Map(categories.map((cat) => [cat.id, cat]));
  const productCategory =
    product?.category_id ? categoryMap.get(product.category_id) ?? null : null;

  const galleryImages =
    product && Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : [];
  const activeImage = galleryImages[selectedImageIndex] ?? galleryImages[0] ?? null;

  const purchasable = product ? isProductPurchasable(product) : false;
  const showCompareAt = product ? hasValidCompareAtPrice(product) : false;

  function handleAddToCart() {
    if (!product || !purchasable) return;
    const safeQty = Math.max(1, Math.min(100, Math.floor(quantity)));
    const ok = addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        price: Number(product.price),
        imageUrl: galleryImages[0] ?? null,
        isAvailable: purchasable,
      },
      safeQty,
      true
    );
    if (ok) {
      setAddedFeedback(true);
      window.setTimeout(() => setAddedFeedback(false), 1800);
    }
  }

  return (
    <div className="bg-[#F7F4EC] text-[#292B26]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-8 sm:py-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 text-xs text-[#5C5E56]">
          <Link to={PUBLIC_ROUTES.home} className="hover:text-[#174B38]">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link to={PUBLIC_ROUTES.shop} className="hover:text-[#174B38]">
            Shop
          </Link>
          {productCategory && (
            <>
              <span aria-hidden="true">/</span>
              <Link
                to={`${PUBLIC_ROUTES.shop}?category=${encodeURIComponent(productCategory.slug)}`}
                className="hover:text-[#174B38]"
              >
                {productCategory.name}
              </Link>
            </>
          )}
          {product && (
            <>
              <span aria-hidden="true">/</span>
              <span className="text-[#292B26] font-medium truncate max-w-[200px] sm:max-w-none">
                {product.name}
              </span>
            </>
          )}
        </nav>

        {unconfigured && (
          <SupabaseNotice
            title="Supabase Connection Required"
            message="Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file to load product details dynamically."
          />
        )}

        {error && <SupabaseNotice title="Unable to Load Product" message={error} variant="error" />}

        {loading && !unconfigured && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 animate-pulse">
            <div className="lg:col-span-6 space-y-4">
              <div className="aspect-[4/3] bg-[#EFECE2]" />
              <div className="flex gap-3">
                <div className="w-20 h-16 bg-[#EFECE2]" />
                <div className="w-20 h-16 bg-[#EFECE2]" />
                <div className="w-20 h-16 bg-[#EFECE2]" />
              </div>
            </div>
            <div className="lg:col-span-6 space-y-5">
              <div className="h-4 w-28 bg-[#EFECE2]" />
              <div className="h-10 w-3/4 bg-[#EFECE2]" />
              <div className="h-7 w-36 bg-[#EFECE2]" />
              <div className="h-24 w-full bg-[#EFECE2]" />
              <div className="h-12 w-full bg-[#EFECE2]" />
            </div>
          </div>
        )}

        {!loading && !unconfigured && !error && !product && (
          <Reveal className="border border-[#DEDAD0] bg-white p-10 sm:p-14 text-center space-y-4">
            <h1 className="font-display text-3xl sm:text-4xl text-[#292B26]">
              Product Not Found
            </h1>
            <p className="text-sm text-[#5C5E56] max-w-md mx-auto">
              We could not find an active product matching this address. It may have been removed or
              temporarily unpublished.
            </p>
            <Link
              to={PUBLIC_ROUTES.shop}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-[#F7F4EC] bg-[#174B38] hover:bg-[#10382A] transition-colors min-h-[44px]"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Return to Shop</span>
            </Link>
          </Reveal>
        )}

        {!loading && product && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
              {/* Left Column: Main Image + Thumbnails Gallery */}
              <Reveal className="lg:col-span-6 space-y-4">
                <div className="aspect-[4/3] bg-[#EFECE2] border border-[#DEDAD0] overflow-hidden">
                  <SafeImage
                    src={activeImage}
                    alt={`${product.name} — view ${selectedImageIndex + 1}`}
                    loading="eager"
                    fetchPriority="high"
                    className="w-full h-full object-cover"
                  />
                </div>

                {galleryImages.length > 1 && (
                  <div
                    role="group"
                    aria-label="Product image gallery thumbnails"
                    className="flex items-center gap-3 overflow-x-auto pb-1"
                  >
                    {galleryImages.map((imgUrl, index) => (
                      <button
                        key={`${imgUrl}-${index}`}
                        type="button"
                        onClick={() => setSelectedImageIndex(index)}
                        aria-label={`View image ${index + 1} of ${product.name}`}
                        aria-current={index === selectedImageIndex}
                        className={`w-20 h-16 shrink-0 bg-[#EFECE2] overflow-hidden border transition-colors ${
                          index === selectedImageIndex
                            ? 'border-[#174B38] ring-1 ring-[#174B38]'
                            : 'border-[#DEDAD0] hover:border-[#B98272]'
                        }`}
                      >
                        <SafeImage
                          src={imgUrl}
                          alt={`${product.name} thumbnail ${index + 1}`}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </Reveal>

              {/* Right Column: Contiguous Purchase Module */}
              <Reveal delay={1} className="lg:col-span-6 space-y-6">
                <div className="space-y-2 border-b border-[#DEDAD0] pb-6">
                  <p className="text-xs text-[#5C5E56]">
                    {productCategory ? productCategory.name : 'Blooms Flower'}
                    {product.is_featured && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="text-[#9B6758] font-medium">Featured</span>
                      </>
                    )}
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-normal text-[#292B26] leading-[1.1]">
                    {product.name}
                  </h1>

                  <div className="pt-2 flex flex-wrap items-baseline gap-3">
                    <span className="text-2xl sm:text-3xl font-medium text-[#174B38] tabular-nums">
                      {formatPKR(Number(product.price))}
                    </span>
                    {showCompareAt && (
                      <span className="text-base text-[#5C5E56] line-through tabular-nums">
                        {formatPKR(Number(product.compare_at_price))}
                      </span>
                    )}
                  </div>

                  <p
                    className={`text-xs pt-1 ${
                      purchasable ? 'text-[#174B38]' : 'text-[#9B6758] font-medium'
                    }`}
                  >
                    {!product.is_available
                      ? 'Currently Unavailable'
                      : STOCK_LABELS[product.stock_status]}
                  </p>
                </div>

                {product.short_description && (
                  <p className="text-[15px] text-[#292B26] leading-relaxed font-medium">
                    {product.short_description}
                  </p>
                )}

                {product.description && (
                  <p className="text-sm sm:text-[15px] text-[#5C5E56] leading-relaxed whitespace-pre-line">
                    {product.description}
                  </p>
                )}

                {/* Quantity Selector & Add to Cart */}
                <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                  <div className="inline-flex items-center border border-[#DEDAD0] bg-white self-start">
                    <button
                      type="button"
                      disabled={!purchasable || quantity <= 1}
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="w-11 h-12 inline-flex items-center justify-center hover:bg-[#EFECE2] disabled:opacity-40 transition-colors"
                    >
                      <Minus className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={quantity}
                      disabled={!purchasable}
                      aria-label="Quantity"
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (Number.isNaN(val)) {
                          setQuantity(1);
                        } else {
                          setQuantity(Math.max(1, Math.min(100, val)));
                        }
                      }}
                      className="w-14 h-12 text-center text-sm font-medium text-[#292B26] tabular-nums focus:outline-none disabled:bg-[#EFECE2]"
                    />
                    <button
                      type="button"
                      disabled={!purchasable || quantity >= 100}
                      onClick={() => setQuantity((q) => Math.min(100, q + 1))}
                      aria-label="Increase quantity"
                      className="w-11 h-12 inline-flex items-center justify-center hover:bg-[#EFECE2] disabled:opacity-40 transition-colors"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!purchasable}
                    onClick={handleAddToCart}
                    className={`flex-1 inline-flex items-center justify-center gap-2.5 h-12 px-7 text-sm font-medium transition-colors duration-150 ${
                      !purchasable
                        ? 'bg-[#EFECE2] text-[#5C5E56] cursor-not-allowed'
                        : addedFeedback
                          ? 'bg-[#215F48] text-white'
                          : 'bg-[#174B38] text-[#F7F4EC] hover:bg-[#10382A]'
                    }`}
                  >
                    {addedFeedback ? (
                      <>
                        <Check className="w-4 h-4" aria-hidden="true" />
                        <span>Added to Cart</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                        <span>{purchasable ? 'Add to Cart' : 'Unavailable'}</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Product WhatsApp Inquiry */}
                <div className="border border-[#DEDAD0] bg-white p-4 space-y-3">
                  <label
                    htmlFor="product-whatsapp-note"
                    className="block text-xs font-medium text-[#292B26]"
                  >
                    Questions or customization request?{' '}
                    <span className="font-normal text-[#5C5E56]">(optional note)</span>
                  </label>
                  <input
                    id="product-whatsapp-note"
                    type="text"
                    maxLength={240}
                    value={inquiryNote}
                    onChange={(e) => setInquiryNote(e.target.value)}
                    placeholder="e.g., Ribbon color, delivery time, greeting card note"
                    className="w-full h-10 px-3 text-xs bg-[#F7F4EC]/50 border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                  <a
                    href={buildWhatsAppUrl(
                      contactInfo.whatsapp_digits,
                      [
                        `Assalam-o-Alaikum ${businessProfile.business_name},`,
                        '',
                        'I would like to inquire about this product:',
                        `Product: ${product.name}`,
                        `Price: ${formatPKR(Number(product.price))}`,
                        `Link: ${window.location.origin}${PUBLIC_ROUTES.product(product.slug)}`,
                        ...(inquiryNote.trim() ? [`Note: ${inquiryNote.trim()}`] : []),
                      ].join('\n')
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 h-11 px-4 text-xs sm:text-sm font-medium border border-[#174B38] text-[#174B38] hover:bg-[#174B38] hover:text-[#F7F4EC] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Ask About This Product on WhatsApp</span>
                  </a>
                  <p className="text-[11px] text-[#5C5E56]">
                    Opens WhatsApp with the product details prefilled — please press Send inside
                    WhatsApp to reach our team.
                  </p>
                </div>

                {/* Delivery & Care Highlights */}
                <div className="border-t border-[#DEDAD0] pt-6 space-y-3 text-xs text-[#5C5E56]">
                  <p className="flex items-center gap-2.5">
                    <Truck className="w-4 h-4 text-[#174B38] shrink-0" aria-hidden="true" />
                    <span>
                      Same-day delivery in {contactInfo.city} · Delivery available in{' '}
                      {contactInfo.service_areas.join(', ')}
                    </span>
                  </p>
                  <p className="flex items-center gap-2.5">
                    <Video className="w-4 h-4 text-[#174B38] shrink-0" aria-hidden="true" />
                    <span>Live WhatsApp video preview before dispatch</span>
                  </p>
                  <p className="flex items-center gap-2.5">
                    <Gift className="w-4 h-4 text-[#174B38] shrink-0" aria-hidden="true" />
                    <span>Complimentary custom greeting card included</span>
                  </p>
                </div>
              </Reveal>
            </div>

            {/* Related Products */}
            {relatedProducts.length > 0 && (
              <section className="mt-20 pt-12 border-t border-[#DEDAD0]">
                <Reveal className="flex items-end justify-between gap-4 mb-8">
                  <h2 className="font-display text-3xl text-[#292B26]">You May Also Like</h2>
                  <Link
                    to={PUBLIC_ROUTES.shop}
                    className="text-sm font-medium text-[#174B38] hover:underline whitespace-nowrap"
                  >
                    View All
                  </Link>
                </Reveal>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                  {relatedProducts.map((rel, idx) => (
                    <Reveal key={rel.id} delay={((idx % 4) as 0 | 1 | 2 | 3)}>
                      <ProductCard
                        product={rel}
                        categoryName={
                          rel.category_id ? categoryMap.get(rel.category_id)?.name : undefined
                        }
                      />
                    </Reveal>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
