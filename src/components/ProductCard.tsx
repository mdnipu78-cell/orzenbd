import React, { useEffect, useState } from 'react';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { isLightHexColor, resolveColorHex } from '../lib/colors';
import { formatBDT } from '../lib/i18n';
import { Language, Product } from '../types/store';
import { SmartImage } from './SmartImage';

interface ProductCardProps {
  product: Product;
  language: Language;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: Product, initialColor?: string) => void;
  onQuickAdd: (product: Product, color?: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  language,
  isWishlisted,
  onToggleWishlist,
  onSelectProduct,
  onQuickAdd,
}) => {
  const [selectedColor, setSelectedColor] = useState<string>(product.colors?.[0] || '');

  useEffect(() => {
    setSelectedColor(product.colors?.[0] || '');
  }, [product.id, product.colors]);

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
  const activeImage =
    (selectedColor && product.colorImages?.[selectedColor]) || product.images?.[0];
  const visibleColors = (product.colors || []).slice(0, 6);
  const extraColorCount = Math.max(0, (product.colors?.length || 0) - 6);

  return (
    <article className="group flex flex-col bg-[#FAF8F5]">
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F3EDE6] border border-[#E4DCD3]/80">
        <button
          type="button"
          onClick={() => onSelectProduct(product, selectedColor || undefined)}
          className="block w-full h-full text-left"
          aria-label={`View ${displayName}`}
        >
          <SmartImage
            src={activeImage}
            alt={displayName}
            className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        </button>

        {(hasDiscount || outOfStock || product.isNewArrival) && (
          <span
            className={`absolute top-3 left-3 px-2.5 py-1 text-[10px] tracking-[0.16em] uppercase font-medium ${
              outOfStock
                ? 'bg-[#FAF8F5] text-[#7D6B69] border border-[#E4DCD3]'
                : 'bg-[#2B090C] text-[#FAF8F5]'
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
          className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center bg-[#FAF8F5]/90 hover:bg-[#FAF8F5] text-[#2B090C] border border-[#E4DCD3] transition-colors"
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#2B090C]' : ''}`} />
        </button>

        {!outOfStock && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickAdd(product, selectedColor || undefined);
            }}
            className="absolute inset-x-3 bottom-3 py-2.5 bg-[#2B090C]/95 text-[#FAF8F5] text-[11px] tracking-[0.18em] uppercase font-medium flex items-center justify-center gap-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-300 hover:bg-[#421116]"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {language === 'bn' ? 'ব্যাগে যোগ করুন' : 'Quick Add'}
          </button>
        )}
      </div>

      <div className="pt-3.5 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#7D6B69] tracking-[0.1em] uppercase">
          <span className="truncate">{product.category}</span>
          {product.rating > 0 && (
            <span className="inline-flex items-center gap-1 shrink-0 tabular-nums text-[#2B090C]">
              <Star className="w-3 h-3 fill-[#2B090C]" />
              {product.rating.toFixed(1)}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelectProduct(product, selectedColor || undefined)}
          className="text-left font-medium text-sm text-[#2B090C] hover:underline underline-offset-4 line-clamp-1"
        >
          {displayName}
        </button>

        <div className="flex items-baseline gap-2 tabular-nums">
          <span className="text-sm font-semibold text-[#2B090C]">
            {formatBDT(effectivePrice)}
          </span>
          {hasDiscount && (
            <span className="text-xs text-[#7D6B69] line-through">
              {formatBDT(product.regularPrice)}
            </span>
          )}
        </div>

        {visibleColors.length > 0 && (
          <div className="pt-1 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              {visibleColors.map((col) => {
                const hex = resolveColorHex(col, product.colorHexes);
                const light = isLightHexColor(hex);
                const active = selectedColor === col;
                return (
                  <button
                    key={`${product.id}-swatch-${col}`}
                    type="button"
                    title={col}
                    aria-label={`Select color ${col}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedColor(col);
                    }}
                    className={`w-4 h-4 rounded-full transition-all border ${
                      light ? 'border-[#C5B7AB]' : 'border-transparent'
                    } ${active ? 'ring-1 ring-[#2B090C] ring-offset-2 ring-offset-[#FAF8F5] scale-110' : 'opacity-85 hover:opacity-100'}`}
                    style={{ backgroundColor: hex }}
                  />
                );
              })}
              {extraColorCount > 0 && (
                <span className="text-[10px] font-medium text-[#7D6B69] pl-0.5">
                  +{extraColorCount}
                </span>
              )}
            </div>
            {product.colors.length > 1 && selectedColor && (
              <span className="text-[10px] text-[#7D6B69] truncate max-w-[90px]">
                {selectedColor}
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
};
