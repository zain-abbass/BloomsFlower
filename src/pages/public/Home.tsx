import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Gift, MessageCircle, Tag, Truck, Video } from 'lucide-react';
import { PUBLIC_ROUTES, SITE_CONFIG } from '../../config/siteConfig';
import { VISUAL_ASSETS } from '../../data/visualAssets';
import { SafeImage } from '../../components/ui/SafeImage';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';
import { SocialLinks } from '../../components/common/SocialLinks';
import { Reveal } from '../../components/common/Reveal';
import { ProductCard } from '../../components/shop/ProductCard';
import { fetchActiveCategories } from '../../services/categoryService';
import { fetchFeaturedProducts } from '../../services/productService';
import { fetchActiveDeals } from '../../services/dealService';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import type { Category, Deal, Product } from '../../types/database';
import { buildTelUrl, buildWhatsAppUrl, formatPKR, formatShortDate } from '../../utils/formatters';

const TRUST_INDICATORS = [
  {
    title: 'Same-Day Delivery in Daska',
    description: 'Fresh hand-delivered bouquets across Daska, plus scheduled delivery to Sialkot and Gujranwala.',
    Icon: Truck,
  },
  {
    title: 'Live WhatsApp Video Preview Before Dispatch',
    description: 'Review your finished arrangement on WhatsApp before it leaves our shop.',
    Icon: Video,
  },
  {
    title: 'Free Custom Greeting Card',
    description: 'Include a personal handwritten or printed note with every bouquet and gift hamper.',
    Icon: Gift,
  },
];

const WEDDING_HIGHLIGHTS = [
  {
    title: 'Nikah Decor',
    description: 'Ivory floral backdrops, serene arches, drapery, and soft candlelight styling.',
  },
  {
    title: 'Mehndi & Mayon',
    description: 'Vibrant marigold, floral swings, seating lounges, and festive stage setups.',
  },
  {
    title: 'Barat & Walima',
    description: 'Architectural stage designs, crystal chandeliers, open marquees, and lighting.',
  },
  {
    title: 'Room & Masehri Decor',
    description: 'Romantic fresh rose canopies, jasmine strands, and refined bedroom styling.',
  },
];

function formatDealBadge(deal: Deal): string {
  if (deal.discount_type === 'percentage' && deal.discount_value !== null) {
    return `${deal.discount_value}% Off`;
  }
  if (deal.discount_type === 'fixed_amount' && deal.discount_value !== null) {
    return `${formatPKR(Number(deal.discount_value))} Off`;
  }
  if (deal.discount_type === 'free_delivery') {
    return 'Free Delivery';
  }
  return 'Special Bundle';
}

export default function Home() {
  const { heroContent, aboutText, contactInfo } = useSiteSettings();

  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [unconfigured, setUnconfigured] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadHomeData() {
      setLoading(true);
      setError(null);

      const [catRes, prodRes, dealRes] = await Promise.all([
        fetchActiveCategories(),
        fetchFeaturedProducts(8),
        fetchActiveDeals(),
      ]);

      if (!active) return;

      if (catRes.unconfigured || prodRes.unconfigured || dealRes.unconfigured) {
        setUnconfigured(true);
      } else {
        const firstErr = catRes.error || prodRes.error || dealRes.error;
        if (firstErr) {
          setError(firstErr);
        }
        setCategories(catRes.data ?? []);
        setFeaturedProducts(prodRes.data ?? []);
        setDeals(dealRes.data ?? []);
      }

      setLoading(false);
    }

    void loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  const categoryNameMap = new Map(categories.map((cat) => [cat.id, cat.name]));
  const heroTitle = heroContent.headline || 'Make Every Moment Bloom.';
  const heroDescription =
    heroContent.subheadline ||
    'Beautiful flowers, thoughtful gifts and unforgettable celebrations — handcrafted with love in Daska.';
  const heroImageSrc = heroContent.hero_image || VISUAL_ASSETS.heroEditorial;
  const aboutStory =
    aboutText.story ||
    'Located at Jinnah Chowk, Circular Road in Daska, Blooms Flower brings together fresh botanical artistry, thoughtful gifting, and full-scale wedding decoration alongside Anwar Sons Events Planner.';

  return (
    <div className="bg-[#F7F4EC] text-[#292B26]">
      {/* A. HERO SECTION */}
      <section className="border-b border-[#DEDAD0]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 px-5 sm:px-8 lg:px-10 py-14 sm:py-20 lg:py-24 flex flex-col justify-center bf-hero-enter">
            <p className="text-xs tracking-[0.16em] uppercase text-[#174B38] font-medium mb-4">
              Daska · Sialkot · Gujranwala
            </p>
            <h1 className="font-display text-[clamp(2.65rem,4.5vw,4.1rem)] font-normal leading-[1.05] tracking-tight text-[#292B26]">
              {heroTitle}
            </h1>
            <p className="mt-6 text-[15px] sm:text-base text-[#5C5E56] leading-relaxed max-w-md">
              {heroDescription}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4 sm:gap-5">
              <Link
                to={PUBLIC_ROUTES.shop}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-medium text-[#F7F4EC] bg-[#174B38] hover:bg-[#10382A] transition-colors duration-150 whitespace-nowrap min-h-[44px]"
              >
                <span>Shop Flowers &amp; Gifts</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to={PUBLIC_ROUTES.weddingEvents}
                className="text-sm font-medium text-[#174B38] border-b border-[#B98272] pb-1 hover:text-[#10382A] hover:border-[#174B38] transition-colors whitespace-nowrap"
              >
                Explore Wedding Decor
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 relative min-h-[300px] sm:min-h-[440px] lg:min-h-[580px] bg-[#EFECE2] overflow-hidden bf-hero-image-enter">
            <SafeImage
              src={heroImageSrc}
              alt="Handcrafted ivory garden roses, blush ranunculus, white lilies, and eucalyptus centerpiece by Blooms Flower"
              loading="eager"
              fetchPriority="high"
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
          </div>
        </div>
      </section>

      {/* B. TRUST INDICATORS */}
      <section aria-label="Service guarantees" className="border-b border-[#DEDAD0] bg-[#EFECE2]/65">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-8 sm:py-10 grid grid-cols-1 md:grid-cols-3 gap-7 lg:gap-10">
          {TRUST_INDICATORS.map(({ title, description, Icon }, idx) => (
            <Reveal key={title} delay={(Math.min(idx, 4) as 0 | 1 | 2 | 3 | 4)} className="flex items-start gap-3.5">
              <Icon className="w-5 h-5 text-[#174B38] shrink-0 mt-0.5 stroke-[1.6]" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-[#292B26]">{title}</p>
                <p className="text-xs text-[#5C5E56] leading-relaxed">{description}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Setup / error notice when Supabase is unavailable */}
      {(unconfigured || error) && (
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pt-10">
          {unconfigured ? (
            <SupabaseNotice
              title="Storefront Ready for Live Supabase Data"
              message="Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file to load live categories, featured products, and promotional offers."
            />
          ) : (
            <SupabaseNotice
              title="Unable to Load Live Catalog Data"
              message={error ?? 'Please try refreshing the page.'}
              variant="error"
            />
          )}
        </div>
      )}

      {/* C. SHOP BY CATEGORY (Dynamic from Supabase) */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-16 sm:py-22">
        <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 sm:mb-12">
          <div className="max-w-xl">
            <p className="text-xs tracking-[0.14em] uppercase text-[#174B38] font-medium mb-2.5">
              Browse Collections
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-normal text-[#292B26] leading-tight">
              Shop by Category
            </h2>
          </div>
          <Link
            to={PUBLIC_ROUTES.shop}
            className="text-sm font-medium text-[#174B38] border-b border-[#DEDAD0] pb-1 hover:border-[#174B38] transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            View All Products
          </Link>
        </Reveal>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {[1, 2, 3, 4].map((idx) => (
              <div key={idx} className="space-y-3 animate-pulse">
                <div className="aspect-[4/5] bg-[#EFECE2]" />
                <div className="h-5 w-2/3 bg-[#EFECE2]" />
              </div>
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="border border-[#DEDAD0] bg-white p-8 sm:p-10 text-center space-y-2">
            <p className="font-display text-2xl text-[#292B26]">Categories Coming Soon</p>
            <p className="text-sm text-[#5C5E56] max-w-md mx-auto">
              Active categories added in your Supabase database (such as Fresh Bouquets, Chocolate
              &amp; Gift Boxes, Car Decor, and Bridal Jewelry) will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {categories.map((category, idx) => (
              <Reveal key={category.id} delay={((idx % 4) as 0 | 1 | 2 | 3)}>
                <Link
                  to={`${PUBLIC_ROUTES.shop}?category=${encodeURIComponent(category.slug)}`}
                  className="group block"
                >
                  <div className="aspect-[4/5] overflow-hidden bg-[#EFECE2] border border-[#DEDAD0] mb-3.5 transition-[border-color,box-shadow] duration-300 [@media(hover:hover)]:group-hover:border-[#174B38]/40 [@media(hover:hover)]:group-hover:shadow-[0_12px_28px_-14px_rgba(23,75,56,0.2)]">
                    <SafeImage
                      src={category.image_url}
                      alt={category.name}
                      loading="lazy"
                      className="w-full h-full object-cover object-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] [@media(hover:hover)]:group-hover:scale-[1.035]"
                    />
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-medium text-[#292B26] group-hover:text-[#174B38] transition-colors">
                    {category.name}
                  </h3>
                  {category.description && (
                    <p className="mt-1 text-xs sm:text-sm text-[#5C5E56] line-clamp-2">
                      {category.description}
                    </p>
                  )}
                </Link>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* D. BESTSELLERS / FEATURED PRODUCTS (Dynamic from Supabase) */}
      <section className="border-t border-[#DEDAD0] bg-[#EFECE2]/40">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-16 sm:py-22">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 sm:mb-12">
            <div className="max-w-xl">
              <p className="text-xs tracking-[0.14em] uppercase text-[#174B38] font-medium mb-2.5">
                Handpicked Favorites
              </p>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-normal text-[#292B26] leading-tight">
                Featured Arrangements
              </h2>
            </div>
            <Link
              to={PUBLIC_ROUTES.shop}
              className="text-sm font-medium text-[#174B38] border-b border-[#DEDAD0] pb-1 hover:border-[#174B38] transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              Browse Full Shop
            </Link>
          </Reveal>

          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {[1, 2, 3, 4].map((idx) => (
                <div key={idx} className="bg-white border border-[#DEDAD0] animate-pulse">
                  <div className="aspect-[4/5] bg-[#EFECE2]" />
                  <div className="p-4 space-y-2.5">
                    <div className="h-3 w-1/3 bg-[#EFECE2]" />
                    <div className="h-5 w-3/4 bg-[#EFECE2]" />
                    <div className="h-4 w-1/2 bg-[#EFECE2]" />
                  </div>
                </div>
              ))}
            </div>
          ) : featuredProducts.length === 0 ? (
            <div className="border border-[#DEDAD0] bg-white p-10 text-center space-y-3">
              <p className="font-display text-2xl text-[#292B26]">No Featured Products Yet</p>
              <p className="text-sm text-[#5C5E56] max-w-md mx-auto">
                Products marked as featured and active in Supabase will automatically appear here.
              </p>
              <Link
                to={PUBLIC_ROUTES.shop}
                className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-[#174B38] border border-[#174B38] hover:bg-[#174B38] hover:text-[#F7F4EC] transition-colors"
              >
                Explore Shop Catalog
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {featuredProducts.map((product, idx) => (
                <Reveal key={product.id} delay={((idx % 4) as 0 | 1 | 2 | 3)}>
                  <ProductCard
                    product={product}
                    categoryName={
                      product.category_id ? categoryNameMap.get(product.category_id) : undefined
                    }
                  />
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* E. PROMOTIONAL BANNER (Hidden gracefully when no active deals exist) */}
      {!loading && deals.length > 0 && (
        <section aria-label="Active offers" className="border-t border-[#DEDAD0] bg-[#DCE6D9]/65">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-14 sm:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              {deals.slice(0, 2).map((deal, idx) => (
                <Reveal
                  key={deal.id}
                  delay={(idx as 0 | 1)}
                  className="bg-white border border-[#C9D8C5] grid grid-cols-1 sm:grid-cols-12 overflow-hidden transition-shadow duration-300 [@media(hover:hover)]:hover:shadow-[0_12px_28px_-14px_rgba(23,75,56,0.2)]"
                >
                  {deal.image_url && (
                    <div className="sm:col-span-5 aspect-[4/3] sm:aspect-auto bg-[#EFECE2]">
                      <SafeImage
                        src={deal.image_url}
                        alt={deal.title}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div
                    className={`${
                      deal.image_url ? 'sm:col-span-7' : 'sm:col-span-12'
                    } p-6 sm:p-8 flex flex-col justify-between gap-4`}
                  >
                    <div className="space-y-2">
                      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9B6758]">
                        <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{formatDealBadge(deal)}</span>
                        {deal.end_date && (
                          <span className="text-[#5C5E56]">
                            · Ends {formatShortDate(deal.end_date)}
                          </span>
                        )}
                      </p>
                      <h2 className="font-display text-2xl sm:text-3xl text-[#292B26]">
                        {deal.title}
                      </h2>
                      {deal.description && (
                        <p className="text-sm text-[#5C5E56] leading-relaxed">{deal.description}</p>
                      )}
                    </div>
                    <Link
                      to={PUBLIC_ROUTES.shop}
                      className="inline-flex items-center gap-2 text-sm font-medium text-[#174B38] hover:text-[#10382A] w-fit"
                    >
                      <span>Shop Offer</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* F. WEDDING & EVENT PREVIEW */}
      <section className="bg-[#174B38] text-[#F7F4EC]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <Reveal className="lg:col-span-6 relative min-h-[300px] sm:min-h-[440px] bg-[#10382A] overflow-hidden">
            <SafeImage
              src={VISUAL_ASSETS.weddingStage}
              alt="Pakistani Nikah and Walima floral stage decoration with chandeliers and fresh blooms"
              loading="lazy"
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
          </Reveal>

          <Reveal delay={1} className="lg:col-span-6 px-5 sm:px-8 lg:px-12 py-14 sm:py-20 flex flex-col justify-center">
            <p className="text-xs tracking-[0.14em] uppercase text-[#DCE6D9] font-medium mb-3">
              Anwar Sons Events Planner
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-normal leading-tight text-white">
              Wedding &amp; Event Decoration
            </h2>
            <p className="mt-4 text-sm sm:text-[15px] text-[#DCE6D9] leading-relaxed max-w-lg">
              Timeless floral architecture crafted for celebrations across Daska, Sialkot, and
              Gujranwala.
            </p>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 border-t border-[#F7F4EC]/15 pt-7">
              {WEDDING_HIGHLIGHTS.map((item) => (
                <div key={item.title} className="space-y-1">
                  <h3 className="font-display text-xl text-white">{item.title}</h3>
                  <p className="text-xs text-[#DCE6D9]/85 leading-relaxed">{item.description}</p>
                </div>
              ))}
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                to={PUBLIC_ROUTES.weddingEvents}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#174B38] bg-[#F7F4EC] hover:bg-white transition-colors min-h-[44px] whitespace-nowrap"
              >
                <span>Explore Wedding &amp; Events</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <a
                href={buildWhatsAppUrl(
                  contactInfo.whatsapp_digits,
                  'Assalam-o-Alaikum, I would like to inquire about wedding/event decoration with Blooms Flower.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-[#F7F4EC] border border-[#F7F4EC]/35 hover:border-white transition-colors min-h-[44px] whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>WhatsApp Inquiry</span>
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* G. WHY BLOOMS FLOWER */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-16 sm:py-22 border-b border-[#DEDAD0]">
        <Reveal className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs tracking-[0.14em] uppercase text-[#174B38] font-medium">
              Why Blooms Flower
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#292B26] leading-tight">
              Trusted in Daska for fresh artistry and attentive care
            </h2>
            <p className="text-sm sm:text-[15px] text-[#5C5E56] leading-relaxed">{aboutStory}</p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-8">
            <div className="space-y-2 border-t border-[#DEDAD0] pt-5">
              <h3 className="font-display text-2xl text-[#292B26]">Delivery Coverage</h3>
              <p className="text-sm text-[#5C5E56] leading-relaxed">
                Dedicated flower and gift delivery across Daska, Sialkot, and Gujranwala with
                video confirmation before dispatch.
              </p>
            </div>
            <div className="space-y-2 border-t border-[#DEDAD0] pt-5">
              <h3 className="font-display text-2xl text-[#292B26]">Direct Personal Service</h3>
              <p className="text-sm text-[#5C5E56] leading-relaxed">
                Speak straight with our florists via WhatsApp{' '}
                <a
                  href={buildWhatsAppUrl(contactInfo.whatsapp_digits)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#174B38] font-medium hover:underline tabular-nums"
                >
                  {contactInfo.whatsapp_number}
                </a>{' '}
                or call{' '}
                <a
                  href={buildTelUrl(contactInfo.secondary_phone || SITE_CONFIG.secondaryPhone)}
                  className="text-[#174B38] font-medium hover:underline tabular-nums"
                >
                  {contactInfo.secondary_phone || SITE_CONFIG.secondaryPhone}
                </a>
                .
              </p>
            </div>
            <div className="space-y-2 border-t border-[#DEDAD0] pt-5">
              <h3 className="font-display text-2xl text-[#292B26]">Retail &amp; Bridal Expertise</h3>
              <p className="text-sm text-[#5C5E56] leading-relaxed">
                From everyday roses and imported lilies to money bouquets, chocolate boxes, car
                decor, and fresh bridal floral jewelry.
              </p>
            </div>
            <div className="space-y-2 border-t border-[#DEDAD0] pt-5">
              <h3 className="font-display text-2xl text-[#292B26]">Complete Event Execution</h3>
              <p className="text-sm text-[#5C5E56] leading-relaxed">
                Full-scale Nikah, Mehndi, Mayon, Barat, Walima, marquee, and lighting setups in
                collaboration with Anwar Sons Events Planner.
              </p>
            </div>
          </div>
        </Reveal>
      </section>

      {/* H. INSTAGRAM / SOCIAL SECTION */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-14 sm:py-16">
        <Reveal className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-lg">
            <p className="text-xs tracking-[0.14em] uppercase text-[#174B38] font-medium">
              Stay Connected
            </p>
            <h2 className="font-display text-3xl text-[#292B26]">
              Follow Our Latest Floral Work
            </h2>
            <p className="text-sm text-[#5C5E56] leading-relaxed">
              Visit our official social pages for seasonal bouquets, custom gift hampers, and
              recent wedding setups across Daska, Sialkot, and Gujranwala.
            </p>
          </div>
          <SocialLinks variant="light" />
        </Reveal>
      </section>
    </div>
  );
}
