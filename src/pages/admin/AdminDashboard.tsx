import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CreditCard,
  FolderTree,
  Globe,
  Images,
  Loader2,
  Package,
  RefreshCw,
  Settings,
  Tag,
} from 'lucide-react';
import { ADMIN_ROUTES } from '../../config/siteConfig';
import {
  fetchDashboardOverview,
  type ExtendedDashboardData,
} from '../../services/settingsService';
import { isDealWithinWindow } from '../../services/dealService';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';
import { formatPKR, formatShortDate } from '../../utils/formatters';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

const QUICK_ACTIONS = [
  {
    to: ADMIN_ROUTES.products,
    label: 'Products Management',
    description: 'Add, edit, price, and organize catalog products.',
    icon: Package,
  },
  {
    to: ADMIN_ROUTES.categories,
    label: 'Categories Management',
    description: 'Manage product categories and display order.',
    icon: FolderTree,
  },
  {
    to: ADMIN_ROUTES.events,
    label: 'Event Portfolio & Gallery',
    description: 'Publish wedding projects and gallery photos.',
    icon: Images,
  },
  {
    to: ADMIN_ROUTES.deals,
    label: 'Deals & Offers',
    description: 'Create and schedule seasonal promotions.',
    icon: Tag,
  },
  {
    to: ADMIN_ROUTES.settings,
    label: 'Website Settings',
    description: 'Edit contact details, hero copy, social links & maps.',
    icon: Settings,
  },
  {
    to: ADMIN_ROUTES.payments,
    label: 'Payment Settings',
    description: 'Configure COD, JazzCash, EasyPaisa & bank instructions.',
    icon: CreditCard,
  },
  {
    to: ADMIN_ROUTES.seo,
    label: 'SEO Settings',
    description: 'Update page titles, meta descriptions & OG image.',
    icon: Globe,
  },
];

function formatDealValueLabel(deal: ExtendedDashboardData['recentDeals'][number]): string {
  if (deal.discount_type === 'free_delivery') return 'Free Delivery';
  if (deal.discount_type === 'bundle') return 'Bundle Offer';
  if (deal.discount_type === 'percentage') {
    return deal.discount_value !== null ? `${deal.discount_value}% Off` : 'Percentage Off';
  }
  return deal.discount_value !== null ? `${formatPKR(deal.discount_value)} Off` : 'Fixed Discount';
}

function getDealStatusLabel(deal: ExtendedDashboardData['recentDeals'][number]): string {
  if (!deal.is_active) return 'Disabled';
  const now = Date.now();
  if (deal.start_date && new Date(deal.start_date).getTime() > now) return 'Scheduled';
  if (deal.end_date && new Date(deal.end_date).getTime() < now) return 'Expired';
  return isDealWithinWindow(deal, now) ? 'Active' : 'Inactive';
}

export default function AdminDashboard() {
  useDocumentTitle('Dashboard · Admin');

  const [data, setData] = useState<ExtendedDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [unconfigured, setUnconfigured] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadOverview() {
    setLoading(true);
    setError(null);
    const res = await fetchDashboardOverview();
    if (res.unconfigured) {
      setUnconfigured(true);
      setData(null);
    } else if (res.error) {
      setError(res.error);
    } else {
      setData(res.data);
    }
    setLoading(false);
  }

  useEffect(() => {
    void loadOverview();
  }, []);

  const summary = data?.summary;

  const statCards = [
    { label: 'Total Products', value: summary?.totalProducts ?? 0, to: ADMIN_ROUTES.products },
    { label: 'Active Products', value: summary?.activeProducts ?? 0, to: ADMIN_ROUTES.products },
    { label: 'Total Categories', value: summary?.totalCategories ?? 0, to: ADMIN_ROUTES.categories },
    { label: 'Active Deals', value: summary?.activeDeals ?? 0, to: ADMIN_ROUTES.deals },
    { label: 'Total Gallery Images', value: summary?.totalGalleryImages ?? 0, to: ADMIN_ROUTES.events },
    { label: 'Total Event Projects', value: summary?.totalEventProjects ?? 0, to: ADMIN_ROUTES.events },
  ];

  return (
    <div className="max-w-6xl space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DEDAD0] pb-6">
        <div>
          <p className="text-xs tracking-[0.12em] uppercase text-[#174B38] font-medium mb-2">
            Storefront &amp; Content Overview
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#292B26]">
            Dashboard
          </h1>
          <p className="mt-2 text-sm text-[#5C5E56] leading-relaxed max-w-2xl">
            Live catalog, portfolio, gallery, and promotion summaries pulled directly from your
            database.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadOverview()}
          disabled={loading}
          className="inline-flex items-center gap-2 h-10 px-4 text-xs font-medium border border-[#DEDAD0] bg-white text-[#292B26] hover:bg-[#F7F4EC] disabled:opacity-50 transition-colors self-start sm:self-auto"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>Refresh Counts</span>
        </button>
      </div>

      {unconfigured && (
        <SupabaseNotice
          title="Supabase Connection Required"
          message="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to load live dashboard metrics and manage website content."
        />
      )}

      {error && (
        <SupabaseNotice title="Unable to Load Dashboard" message={error} variant="error" />
      )}

      {/* Live Metric Cards */}
      <section aria-label="Catalog summary metrics" className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((card) => (
          <Link
            key={card.label}
            to={card.to}
            className="group border border-[#DEDAD0] bg-white p-5 hover:border-[#174B38] transition-colors flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#5C5E56]">{card.label}</span>
              <ArrowRight
                className="w-3.5 h-3.5 text-[#DEDAD0] group-hover:text-[#174B38] transition-colors shrink-0"
                aria-hidden="true"
              />
            </div>
            <p className="font-mono text-3xl font-medium text-[#292B26] tabular-nums">
              {loading ? '—' : unconfigured ? '0' : card.value}
            </p>
          </Link>
        ))}
      </section>

      {/* Secondary Live Lists */}
      {!loading && !unconfigured && !error && data && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recently Added Products */}
          <section className="border border-[#DEDAD0] bg-white flex flex-col">
            <div className="px-5 py-4 border-b border-[#DEDAD0] flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-medium text-[#292B26]">
                Recently Added Products
              </h2>
              <Link
                to={ADMIN_ROUTES.products}
                className="text-xs font-medium text-[#174B38] hover:underline whitespace-nowrap"
              >
                Manage
              </Link>
            </div>
            {data.recentProducts.length === 0 ? (
              <div className="p-5 text-sm text-[#5C5E56]">
                No products added yet. Create your first product to populate the storefront.
              </div>
            ) : (
              <ul className="divide-y divide-[#DEDAD0]/70">
                {data.recentProducts.map((product) => (
                  <li key={product.id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#292B26] truncate">{product.name}</p>
                      <p className="text-xs text-[#5C5E56]">
                        {formatShortDate(product.created_at)} ·{' '}
                        {product.is_active ? 'Active' : 'Hidden'}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#292B26] shrink-0 tabular-nums">
                      {formatPKR(product.price)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Recently Updated Products */}
          <section className="border border-[#DEDAD0] bg-white flex flex-col">
            <div className="px-5 py-4 border-b border-[#DEDAD0] flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-medium text-[#292B26]">
                Recently Updated Products
              </h2>
              <Link
                to={ADMIN_ROUTES.products}
                className="text-xs font-medium text-[#174B38] hover:underline whitespace-nowrap"
              >
                View All
              </Link>
            </div>
            {data.updatedProducts.length === 0 ? (
              <div className="p-5 text-sm text-[#5C5E56]">
                Product updates will appear here once catalog items are saved.
              </div>
            ) : (
              <ul className="divide-y divide-[#DEDAD0]/70">
                {data.updatedProducts.map((product) => (
                  <li key={product.id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#292B26] truncate">{product.name}</p>
                      <p className="text-xs text-[#5C5E56]">
                        Updated {formatShortDate(product.updated_at)}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#5C5E56] shrink-0">
                      {product.is_featured ? 'Featured' : product.stock_status.replace(/_/g, ' ')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Recent Deals */}
          <section className="border border-[#DEDAD0] bg-white flex flex-col">
            <div className="px-5 py-4 border-b border-[#DEDAD0] flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-medium text-[#292B26]">Recent Deals</h2>
              <Link
                to={ADMIN_ROUTES.deals}
                className="text-xs font-medium text-[#174B38] hover:underline whitespace-nowrap"
              >
                Manage
              </Link>
            </div>
            {data.recentDeals.length === 0 ? (
              <div className="p-5 text-sm text-[#5C5E56]">
                No promotions created yet. Add seasonal offers in Deals &amp; Offers.
              </div>
            ) : (
              <ul className="divide-y divide-[#DEDAD0]/70">
                {data.recentDeals.map((deal) => (
                  <li key={deal.id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#292B26] truncate">{deal.title}</p>
                      <p className="text-xs text-[#5C5E56]">
                        {formatDealValueLabel(deal)} · {getDealStatusLabel(deal)}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] text-[#5C5E56] shrink-0">
                      {deal.end_date ? formatShortDate(deal.end_date) : 'Open'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* Quick Action Shortcuts */}
      <section className="space-y-4">
        <div className="border-b border-[#DEDAD0] pb-3">
          <h2 className="font-display text-2xl font-medium text-[#292B26]">Quick Actions</h2>
          <p className="text-xs text-[#5C5E56] mt-0.5">
            Jump directly to any content or storefront configuration module.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.to}
                to={action.to}
                className="group border border-[#DEDAD0] bg-white p-5 hover:border-[#174B38] transition-colors space-y-2.5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="w-9 h-9 bg-[#F7F4EC] border border-[#DEDAD0] flex items-center justify-center text-[#174B38]">
                    <Icon className="w-4 h-4 stroke-[1.7]" aria-hidden="true" />
                  </div>
                  <ArrowRight
                    className="w-4 h-4 text-[#DEDAD0] group-hover:text-[#174B38] transition-colors"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="text-sm font-medium text-[#292B26]">{action.label}</h3>
                <p className="text-xs text-[#5C5E56] leading-relaxed">{action.description}</p>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
