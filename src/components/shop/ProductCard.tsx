import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ShoppingBag } from 'lucide-react';
import type { Product } from '../../types/database';
import { PUBLIC_ROUTES } from '../../config/siteConfig';
import { useCart } from '../../context/CartContext';
import { hasValidCompareAtPrice, isProductPurchasable } from '../../services/productService';
import { formatPKR } from '../../utils/formatters';
import { SafeImage } from '../ui/SafeImage';

const STOCK_LABELS: Record<Product['stock_status'], string> = {
  in_stock: 'In Stock',
  low_stock: 'Limited Stock',
  made_to_order: 'Made to Order',
  out_of_stock: 'Out of Stock',
};

interface ProductCardProps {
  product: Product;
  categoryName?: string;
}

export function ProductCard({ product, categoryName }: ProductCardProps) {
  const { addItem } = useCart();
  const [justAdded, setJustAdded] = useState(false);

  const purchasable = isProductPurchasable(product);
  const showCompareAt = hasValidCompareAtPrice(product);
  const primaryImage = Array.isArray(product.images) ? product.images[0] : null;
  const stockLabel = !product.is_available
    ? 'Unavailable'
    : STOCK_LABELS[product.stock_status] ?? 'In Stock';

  function handleAddToCart() {
    if (!purchasable) return;
    const ok = addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        price: Number(product.price),
        imageUrl: primaryImage ?? null,
        isAvailable: purchasable,
      },
      1,
      true
    );
    if (ok) {
      setJustAdded(true);
      window.setTimeout(() => setJustAdded(false), 1600);
    }
  }

  return (
    <article className="group flex flex-col bg-white border border-[#DEDAD0] transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] [@media(hover:hover)]:hover:-translate-y-0.5 [@media(hover:hover)]:hover:border-[#174B38]/40 [@media(hover:hover)]:hover:shadow-[0_12px_28px_-14px_rgba(23,75,56,0.22)]">
      <Link
        to={PUBLIC_ROUTES.product(product.slug)}
        className="block relative aspect-[4/5] bg-[#EFECE2] overflow-hidden"
      >
        <SafeImage
          src={primaryImage}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover object-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] [@media(hover:hover)]:group-hover:scale-[1.035]"
        />
      </Link>

      <div className="flex-1 flex flex-col p-3.5 sm:p-4 gap-2">
        {/* Quiet unboxed metadata line */}
        <p className="text-[11px] sm:text-xs text-[#5C5E56] truncate">
          {categoryName ? <span>{categoryName}</span> : <span>Blooms Flower</span>}
          {product.is_featured && (
            <>
              <span aria-hidden="true"> · </span>
              <span className="text-[#9B6758] font-medium">Featured</span>
            </>
          )}
        </p>

        <h3 className="font-display text-lg sm:text-xl font-medium text-[#292B26] leading-snug line-clamp-2">
          <Link
            to={PUBLIC_ROUTES.product(product.slug)}
            className="hover:text-[#174B38] transition-colors"
          >
            {product.name}
          </Link>
        </h3>

        <div className="flex flex-wrap items-baseline gap-2 pt-0.5">
          <span className="text-sm sm:text-[15px] font-semibold text-[#174B38] tabular-nums">
            {formatPKR(Number(product.price))}
          </span>
          {showCompareAt && (
            <span className="text-xs text-[#5C5E56] line-through tabular-nums">
              {formatPKR(Number(product.compare_at_price))}
            </span>
          )}
        </div>

        <p
          className={`text-[11px] sm:text-xs ${
            purchasable ? 'text-[#5C5E56]' : 'text-[#9B6758] font-medium'
          }`}
        >
          {stockLabel}
        </p>

        <div className="mt-auto pt-3 flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            disabled={!purchasable}
            onClick={handleAddToCart}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors duration-150 min-h-[38px] whitespace-nowrap ${
              !purchasable
                ? 'bg-[#EFECE2] text-[#5C5E56] cursor-not-allowed'
                : justAdded
                  ? 'bg-[#215F48] text-white'
                  : 'bg-[#174B38] text-[#F7F4EC] hover:bg-[#10382A]'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{purchasable ? 'Add to Cart' : 'Unavailable'}</span>
              </>
            )}
          </button>

          <Link
            to={PUBLIC_ROUTES.product(product.slug)}
            className="inline-flex items-center justify-center px-3 py-2 text-xs font-medium border border-[#DEDAD0] text-[#292B26] hover:border-[#174B38] hover:text-[#174B38] transition-colors min-h-[38px] whitespace-nowrap"
          >
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}
