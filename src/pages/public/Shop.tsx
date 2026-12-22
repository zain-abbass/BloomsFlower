import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { PageIntro } from '../../components/common/PageIntro';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';
import { ProductCard } from '../../components/shop/ProductCard';
import { Reveal } from '../../components/common/Reveal';
import { fetchActiveCategories } from '../../services/categoryService';
import { fetchActiveProducts } from '../../services/productService';
import type { Category, Product } from '../../types/database';

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'newest';

const PAGE_SIZE = 12;

const SORT_LABELS: Record<SortOption, string> = {
  featured: 'Featured',
  price_asc: 'Price: Low to High',
  price_desc: 'Price: High to Low',
  newest: 'Newest',
};

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategorySlug = searchParams.get('category') ?? 'all';

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [loading, setLoading] = useState(true);
  const [unconfigured, setUnconfigured] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadCatalog() {
      setLoading(true);
      setError(null);
      const [catRes, prodRes] = await Promise.all([
        fetchActiveCategories(),
        fetchActiveProducts(),
      ]);

      if (!active) return;

      if (catRes.unconfigured || prodRes.unconfigured) {
        setUnconfigured(true);
      } else if (catRes.error || prodRes.error) {
        setError(catRes.error || prodRes.error);
      } else {
        setCategories(catRes.data ?? []);
        setProducts(prodRes.data ?? []);
      }
      setLoading(false);
    }

    void loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  // Reset pagination whenever filters or sort change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [activeCategorySlug, searchQuery, sortBy]);

  const categoryMap = useMemo(
    () => new Map(categories.map((cat) => [cat.id, cat.name])),
    [categories]
  );

  const activeCategoryObj = useMemo(
    () => categories.find((cat) => cat.slug === activeCategorySlug) ?? null,
    [categories, activeCategorySlug]
  );

  const filteredAndSortedProducts = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    const filtered = products.filter((product) => {
      if (activeCategorySlug !== 'all') {
        if (!activeCategoryObj || product.category_id !== activeCategoryObj.id) {
          return false;
        }
      }

      if (normalizedQuery) {
        const nameMatch = product.name.toLowerCase().includes(normalizedQuery);
        const shortMatch = (product.short_description ?? '').toLowerCase().includes(normalizedQuery);
        const descMatch = (product.description ?? '').toLowerCase().includes(normalizedQuery);
        if (!nameMatch && !shortMatch && !descMatch) return false;
      }

      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      switch (sortBy) {
        case 'price_asc':
          return Number(a.price) - Number(b.price);
        case 'price_desc':
          return Number(b.price) - Number(a.price);
        case 'newest':
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case 'featured':
        default: {
          if (a.is_featured !== b.is_featured) {
            return a.is_featured ? -1 : 1;
          }
          if (a.display_order !== b.display_order) {
            return a.display_order - b.display_order;
          }
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        }
      }
    });

    return sorted;
  }, [products, activeCategorySlug, activeCategoryObj, searchQuery, sortBy]);

  const paginatedProducts = filteredAndSortedProducts.slice(0, visibleCount);
  const hasMore = filteredAndSortedProducts.length > visibleCount;
  const hasActiveFilters =
    activeCategorySlug !== 'all' || searchQuery.trim().length > 0 || sortBy !== 'featured';

  function handleSelectCategory(slug: string) {
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') {
      next.delete('category');
    } else {
      next.set('category', slug);
    }
    setSearchParams(next, { replace: true });
  }

  function handleClearFilters() {
    setSearchQuery('');
    setSortBy('featured');
    handleSelectCategory('all');
  }

  return (
    <div className="bg-[#F7F4EC] text-[#292B26]">
      <PageIntro
        eyebrow="Florist & Gifting Catalog"
        title="Shop"
        description="Handcrafted fresh bouquets, chocolate & gift boxes, bridal floral jewelry, and car decor — delivered across Daska, Sialkot, and Gujranwala."
      />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pt-10 sm:pt-12 pb-6 space-y-6">
        {unconfigured && (
          <SupabaseNotice
            title="Catalog Ready for Supabase Connection"
            message="Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file to load live categories and products from Supabase."
          />
        )}

        {error && (
          <SupabaseNotice title="Unable to Load Catalog" message={error} variant="error" />
        )}

        {/* Search & Sort Controls */}
        {!unconfigured && !error && (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-[#5C5E56] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search bouquets, gifts, or flowers…"
                aria-label="Search products by name or description"
                className="w-full h-11 pl-10 pr-9 text-sm bg-white border border-[#DEDAD0] text-[#292B26] placeholder:text-[#5C5E56]/70 focus:border-[#174B38] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5C5E56] hover:text-[#292B26]"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-3 self-start md:self-auto">
              <label
                htmlFor="shop-sort"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5E56] whitespace-nowrap"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sort</span>
              </label>
              <select
                id="shop-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-11 px-3 pr-8 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
              >
                {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
                  <option key={key} value={key}>
                    {SORT_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Sticky Category Filter Bar (layered directly beneath sticky main header) */}
      {!unconfigured && !error && (
        <div
          aria-label="Category filter bar"
          className="sticky top-[var(--public-header-height,64px)] z-30 w-full bg-[#F7F4EC]/98 backdrop-blur-sm border-y border-[#DEDAD0]"
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-3 flex items-center justify-between gap-4">
            <div
              role="group"
              aria-label="Filter products by category"
              className="flex flex-nowrap md:flex-wrap items-center gap-2 overflow-x-auto pb-0.5 md:pb-0 min-w-0 flex-1"
            >
              <button
                type="button"
                onClick={() => handleSelectCategory('all')}
                className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
                  activeCategorySlug === 'all'
                    ? 'bg-[#174B38] text-[#F7F4EC]'
                    : 'bg-[#EFECE2] text-[#292B26] hover:bg-[#DCE6D9]'
                }`}
              >
                All Products
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.slug)}
                  className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
                    activeCategorySlug === cat.slug
                      ? 'bg-[#174B38] text-[#F7F4EC]'
                      : 'bg-[#EFECE2] text-[#292B26] hover:bg-[#DCE6D9]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="hidden sm:flex items-center gap-4 text-xs text-[#5C5E56] shrink-0">
              <span className="tabular-nums whitespace-nowrap">
                {filteredAndSortedProducts.length}{' '}
                {filteredAndSortedProducts.length === 1 ? 'product' : 'products'}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="font-medium text-[#174B38] hover:underline whitespace-nowrap"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-8 sm:py-12 space-y-8">
        {/* Compact mobile count / clear row */}
        {!unconfigured && !error && !loading && (
          <div className="flex sm:hidden items-center justify-between text-xs text-[#5C5E56]">
            <span className="tabular-nums">
              {filteredAndSortedProducts.length}{' '}
              {filteredAndSortedProducts.length === 1 ? 'product' : 'products'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="font-medium text-[#174B38] hover:underline whitespace-nowrap"
              >
                Clear Filters
              </button>
            )}
          </div>
        )}

        {/* Loading Skeletons */}
        {loading && !unconfigured && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((idx) => (
              <div key={idx} className="bg-white border border-[#DEDAD0] animate-pulse">
                <div className="aspect-[4/5] bg-[#EFECE2]" />
                <div className="p-4 space-y-2.5">
                  <div className="h-3 w-1/3 bg-[#EFECE2]" />
                  <div className="h-5 w-4/5 bg-[#EFECE2]" />
                  <div className="h-4 w-1/2 bg-[#EFECE2]" />
                  <div className="h-9 w-full bg-[#EFECE2] mt-3" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty Catalog State */}
        {!loading && !unconfigured && !error && products.length === 0 && (
          <Reveal className="border border-[#DEDAD0] bg-white p-10 sm:p-14 text-center space-y-3">
            <h2 className="font-display text-3xl text-[#292B26]">No Published Products Yet</h2>
            <p className="text-sm text-[#5C5E56] max-w-md mx-auto">
              Once active products are added to your Supabase database, they will appear here
              automatically.
            </p>
          </Reveal>
        )}

        {/* Empty Search / Filter State */}
        {!loading &&
          !unconfigured &&
          !error &&
          products.length > 0 &&
          filteredAndSortedProducts.length === 0 && (
            <Reveal className="border border-[#DEDAD0] bg-white p-10 sm:p-14 text-center space-y-4">
              <h2 className="font-display text-2xl sm:text-3xl text-[#292B26]">
                No Matching Products Found
              </h2>
              <p className="text-sm text-[#5C5E56] max-w-md mx-auto">
                Try adjusting your search keywords or clearing your active category filter.
              </p>
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-[#F7F4EC] bg-[#174B38] hover:bg-[#10382A] transition-colors min-h-[42px]"
              >
                Clear Filters
              </button>
            </Reveal>
          )}

        {/* Responsive Product Grid: 2 cols mobile, 3 cols md, 4 cols lg */}
        {!loading && !unconfigured && !error && paginatedProducts.length > 0 && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {paginatedProducts.map((product, idx) => (
                <Reveal key={product.id} delay={((idx % 4) as 0 | 1 | 2 | 3)}>
                  <ProductCard
                    product={product}
                    categoryName={
                      product.category_id ? categoryMap.get(product.category_id) : undefined
                    }
                  />
                </Reveal>
              ))}
            </div>

            {hasMore && (
              <Reveal className="pt-6 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="inline-flex items-center justify-center px-7 py-3 text-sm font-medium border border-[#174B38] text-[#174B38] hover:bg-[#174B38] hover:text-[#F7F4EC] transition-colors min-h-[44px]"
                >
                  Load More Products ({filteredAndSortedProducts.length - visibleCount} remaining)
                </button>
              </Reveal>
            )}
          </>
        )}
      </div>
    </div>
  );
}
