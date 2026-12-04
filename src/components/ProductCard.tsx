import React from 'react';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { Language, Product } from '../types/store';
import { formatBDT } from '../lib/i18n';
import { SmartImage } from './SmartImage';

interface ProductCardProps {
  product: Product;
  language: Language;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  language,
  isWishlisted,
  onToggleWishlist,
  onSelectProduct,
  onQuickAdd,
}) => {
  const effectivePrice =
    product.salePrice && product.salePrice > 0 && product.salePrice < product.regularPrice
      ? product.salePrice
      : product.regularPrice;
  const hasDiscount = effectivePrice < product.regularPrice;
  const discountPercent = hasDiscount
    ? Math.round(((product.regularPrice - effectivePrice) / product.regularPrice) * 100)
    : 0;
  const displayName = language === 'bn' && product.nameBn ? product.nameBn : product.name;
  const outOfStock = product.stock <= 0;

  return (
    <article className="group flex flex-col bg-[#FFFFFF]">
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F6F6F4] border border-[#E5E5E5]/70">
        <button
          type="button"
          onClick={() => onSelectProduct(product)}
          className="block w-full h-full text-left"
          aria-label={`View ${displayName}`}
        >
          <SmartImage
            src={product.images?.[0]}
            alt={displayName}
            className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        </button>

        {(hasDiscount || outOfStock || product.isNewArrival) && (
          <span
            className={`absolute top-3 left-3 px-2.5 py-1 text-[10px] tracking-[0.16em] uppercase font-medium ${
              outOfStock
                ? 'bg-[#FFFFFF] text-[#767676] border border-[#E5E5E5]'
                : 'bg-[#0B0B0B] text-[#FFFFFF]'
            }`}
          >
            {outOfStock
              ? language === 'bn'
                ? 'স্টক শেষ'
                : 'Sold Out'
              : hasDiscount
                ? `-${discountPercent}%`
                : language === 'bn'
                  ? 'নতুন'
                  : 'New'}
          </span>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center bg-[#FFFFFF]/90 hover:bg-[#FFFFFF] text-[#0B0B0B] border border-[#E5E5E5] transition-colors"
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#0B0B0B]' : ''}`} />
        </button>

        {!outOfStock && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickAdd(product);
            }}
            className="absolute inset-x-3 bottom-3 py-2.5 bg-[#0B0B0B]/95 text-[#FFFFFF] text-[11px] tracking-[0.18em] uppercase font-medium flex items-center justify-center gap-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-300 hover:bg-[#0B0B0B]"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {language === 'bn' ? 'ব্যাগে যোগ করুন' : 'Quick Add'}
          </button>
        )}
      </div>

      <div className="pt-3.5 flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#767676] tracking-[0.1em] uppercase">
          <span className="truncate">{product.category}</span>
          {product.rating > 0 && (
            <span className="inline-flex items-center gap-1 shrink-0 tabular-nums text-[#0B0B0B]">
              <Star className="w-3 h-3 fill-[#0B0B0B]" />
              {product.rating.toFixed(1)}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelectProduct(product)}
          className="text-left font-medium text-sm text-[#0B0B0B] hover:underline underline-offset-4 line-clamp-1"
        >
          {displayName}
        </button>

        <div className="flex items-baseline gap-2 tabular-nums">
          <span className="text-sm font-semibold text-[#0B0B0B]">
            {formatBDT(effectivePrice)}
          </span>
          {hasDiscount && (
            <span className="text-xs text-[#767676] line-through">
              {formatBDT(product.regularPrice)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
};
