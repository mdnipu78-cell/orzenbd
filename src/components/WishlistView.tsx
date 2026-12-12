import React from 'react';
import { Heart } from 'lucide-react';
import { Language, Product } from '../types/store';
import { t } from '../lib/i18n';
import { ProductCard } from './ProductCard';

interface WishlistViewProps {
  language: Language;
  products: Product[];
  wishlistIds: string[];
  onToggleWishlist: (id: string) => void;
  onSelectProduct: (p: Product, initialColor?: string) => void;
  onQuickAdd: (p: Product, color?: string) => void;
  onExploreShop: () => void;
}

export const WishlistView: React.FC<WishlistViewProps> = ({
  language,
  products,
  wishlistIds,
  onToggleWishlist,
  onSelectProduct,
  onQuickAdd,
  onExploreShop,
}) => {
  const saved = products.filter((p) => wishlistIds.includes(p.id) && p.status === 'active');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 text-[#33080E]">
      <div className="border-b border-[#D8C9BA] pb-6 mb-10">
        <p className="text-[11px] tracking-[0.24em] uppercase text-[#4A0D15] font-semibold mb-2">
          SAVED PIECES
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#33080E]">
          {t(language, 'wishlist')} ({saved.length})
        </h1>
      </div>

      {saved.length === 0 ? (
        <div className="border border-[#D8C9BA] bg-[#EAE0D4] p-14 text-center space-y-4">
          <Heart className="w-7 h-7 mx-auto text-[#4A0D15]" />
          <p className="text-sm text-[#5D413E]">
            {language === 'bn'
              ? 'আপনার পছন্দের তালিকায় এখনো কোনো পোশাক যোগ করা হয়নি।'
              : 'No pieces saved in your wishlist yet.'}
          </p>
          <button
            type="button"
            onClick={onExploreShop}
            className="px-6 py-3 bg-[#4A0D15] text-[#FAF5EE] text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#60141E] transition-colors"
          >
            {t(language, 'exploreCollection')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {saved.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              language={language}
              isWishlisted={true}
              onToggleWishlist={onToggleWishlist}
              onSelectProduct={onSelectProduct}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      )}
    </div>
  );
};
