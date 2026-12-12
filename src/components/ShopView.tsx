import React, { useMemo, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { isLightHexColor, resolveColorHex } from '../lib/colors';
import { Category, Language, Product } from '../types/store';
import { formatBDT, t } from '../lib/i18n';
import { ProductCard } from './ProductCard';

interface ShopViewProps {
  language: Language;
  products: Product[];
  categories: Category[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  wishlistIds: string[];
  recentlyViewedIds: string[];
  onToggleWishlist: (id: string) => void;
  onSelectProduct: (product: Product, initialColor?: string) => void;
  onQuickAdd: (product: Product, color?: string) => void;
}

type SortOption = 'popular' | 'newest' | 'price_asc' | 'price_desc';

export const ShopView: React.FC<ShopViewProps> = ({
  language,
  products,
  categories,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  wishlistIds,
  recentlyViewedIds,
  onToggleWishlist,
  onSelectProduct,
  onQuickAdd,
}) => {
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<number>(25000);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeProducts = useMemo(
    () => products.filter((p) => p.status === 'active'),
    [products]
  );

  const allSizes = useMemo(() => {
    const s = new Set<string>();
    activeProducts.forEach((p) => p.sizes?.forEach((sz) => s.add(sz)));
    return Array.from(s);
  }, [activeProducts]);

  const allColors = useMemo(() => {
    const c = new Set<string>();
    activeProducts.forEach((p) => p.colors?.forEach((col) => c.add(col)));
    return Array.from(c);
  }, [activeProducts]);

  const getEffectivePrice = (p: Product) =>
    p.salePrice && p.salePrice > 0 && p.salePrice < p.regularPrice ? p.salePrice : p.regularPrice;

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeProducts
      .filter((p) => {
        if (selectedCategory && selectedCategory !== 'All' && p.category !== selectedCategory) {
          return false;
        }
        if (q) {
          const hay = `${p.name} ${p.nameBn || ''} ${p.category} ${p.sku} ${p.description}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (selectedSize && !p.sizes?.includes(selectedSize)) return false;
        if (selectedColor && !p.colors?.includes(selectedColor)) return false;
        if (getEffectivePrice(p) > maxPrice) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return getEffectivePrice(a) - getEffectivePrice(b);
        if (sortBy === 'price_desc') return getEffectivePrice(b) - getEffectivePrice(a);
        if (sortBy === 'popular') return (b.salesCount || 0) - (a.salesCount || 0);
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      });
  }, [activeProducts, selectedCategory, searchQuery, selectedSize, selectedColor, maxPrice, sortBy]);

  const recentlyViewed = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => activeProducts.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p))
        .slice(0, 4),
    [recentlyViewedIds, activeProducts]
  );

  const resetFilters = () => {
    onSelectCategory('All');
    onSearchChange('');
    setSelectedSize('');
    setSelectedColor('');
    setMaxPrice(25000);
  };

  const FilterPanel = (
    <div className="space-y-8">
      <div>
        <h3 className="text-[11px] tracking-[0.22em] uppercase font-semibold text-[#4A0D15] mb-3.5">
          {t(language, 'categories')}
        </h3>
        <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => onSelectCategory('All')}
            className={`block w-full text-left text-xs py-1.5 px-2 transition-colors ${
              selectedCategory === 'All' || !selectedCategory
                ? 'bg-[#4A0D15] text-[#FAF5EE] font-semibold'
                : 'text-[#5D413E] hover:text-[#4A0D15] hover:bg-[#EAE0D4]'
            }`}
          >
            {language === 'bn' ? 'সকল কালেকশন' : 'All Collections'} ({activeProducts.length})
          </button>
          {categories
            .filter((c) => c.isActive)
            .map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.name)}
                className={`block w-full text-left text-xs py-1.5 px-2 transition-colors ${
                  selectedCategory === cat.name
                    ? 'bg-[#4A0D15] text-[#FAF5EE] font-semibold'
                    : 'text-[#5D413E] hover:text-[#4A0D15] hover:bg-[#EAE0D4]'
                }`}
              >
                {language === 'bn' ? cat.nameBn : cat.name}
              </button>
            ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-[11px] tracking-[0.18em] uppercase font-semibold text-[#4A0D15] mb-2">
          <span>{language === 'bn' ? 'সর্বোচ্চ মূল্য' : 'Max Price'}</span>
          <span className="tabular-nums">{formatBDT(maxPrice)}</span>
        </div>
        <input
          type="range"
          min={500}
          max={25000}
          step={250}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#4A0D15]"
        />
      </div>

      {allSizes.length > 0 && (
        <div>
          <h3 className="text-[11px] tracking-[0.22em] uppercase font-semibold text-[#4A0D15] mb-3">
            {language === 'bn' ? 'সাইজ' : 'Size'}
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {allSizes.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setSelectedSize(selectedSize === sz ? '' : sz)}
                className={`px-2.5 py-1 text-xs border transition-colors ${
                  selectedSize === sz
                    ? 'bg-[#4A0D15] text-[#FAF5EE] border-[#4A0D15] font-semibold'
                    : 'bg-[#FAF5EE] text-[#33080E] border-[#D8C9BA] hover:border-[#4A0D15]'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>
      )}

      {allColors.length > 0 && (
        <div>
          <h3 className="text-[11px] tracking-[0.22em] uppercase font-semibold text-[#4A0D15] mb-3">
            {language === 'bn' ? 'রং' : 'Color'}
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {allColors.map((col) => {
              const hex = resolveColorHex(col);
              const light = isLightHexColor(hex);
              return (
                <button
                  key={col}
                  type="button"
                  onClick={() => setSelectedColor(selectedColor === col ? '' : col)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border transition-colors ${
                    selectedColor === col
                      ? 'bg-[#4A0D15] text-[#FAF5EE] border-[#4A0D15] font-semibold'
                      : 'bg-[#FAF5EE] text-[#33080E] border-[#D8C9BA] hover:border-[#4A0D15]'
                  }`}
                >
                  <span
                    className={`w-3 h-3 rounded-full shrink-0 border ${
                      light ? 'border-[#C5B7AB]' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                  {col}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={resetFilters}
        className="w-full py-2.5 border border-[#4A0D15] text-[#4A0D15] text-xs tracking-[0.18em] uppercase font-semibold hover:bg-[#4A0D15] hover:text-[#FAF5EE] transition-colors"
      >
        {language === 'bn' ? 'ফিল্টার রিসেট' : 'Reset Filters'}
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 text-[#33080E]">
      <div className="border-b border-[#D8C9BA] pb-8 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.24em] uppercase text-[#7E4D4F] font-semibold mb-2">
            ORZEN CATALOG
          </p>
          <h1 className="font-editorial text-3xl sm:text-5xl font-medium text-[#33080E]">
            {selectedCategory && selectedCategory !== 'All'
              ? selectedCategory
              : language === 'bn'
                ? 'সকল মেন্সওয়্যার'
                : 'Menswear Archive'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t(language, 'searchPlaceholder')}
            className="w-full sm:w-64 px-3.5 py-2 border border-[#D8C9BA] bg-[#EAE0D4] text-xs text-[#33080E] placeholder:text-[#846D69] focus:outline-none focus:border-[#4A0D15]"
          />

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="px-3.5 py-2 border border-[#D8C9BA] bg-[#FAF5EE] text-xs tracking-[0.1em] uppercase focus:outline-none focus:border-[#4A0D15]"
            aria-label="Sort products"
          >
            <option value="newest">{language === 'bn' ? 'সর্বশেষ' : 'Sort: Newest'}</option>
            <option value="popular">{language === 'bn' ? 'জনপ্রিয়তা' : 'Sort: Popularity'}</option>
            <option value="price_asc">{language === 'bn' ? 'দাম: কম থেকে বেশি' : 'Price: Low to High'}</option>
            <option value="price_desc">{language === 'bn' ? 'দাম: বেশি থেকে কম' : 'Price: High to Low'}</option>
          </select>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2 border border-[#4A0D15] text-[#4A0D15] text-xs tracking-[0.16em] uppercase"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {language === 'bn' ? 'ফিল্টার' : 'Filters'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <aside className="hidden lg:block lg:col-span-3">{FilterPanel}</aside>

        <div className="lg:col-span-9">
          <p className="text-xs text-[#7D6B69] mb-6 tabular-nums">
            {filtered.length} {language === 'bn' ? 'টি প্রোডাক্ট পাওয়া গেছে' : 'pieces available'}
          </p>

          {filtered.length === 0 ? (
            <div className="border border-[#D8C9BA] bg-[#EAE0D4] p-12 text-center space-y-4">
              <p className="text-sm text-[#5C413E]">
                {language === 'bn'
                  ? 'আপনার ফিল্টারের সাথে মিল রয়েছে এমন কোনো প্রোডাক্ট পাওয়া যায়নি।'
                  : 'No pieces match your current filters.'}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-6 py-2.5 bg-[#4A0D15] text-[#FAF5EE] text-xs tracking-[0.2em] uppercase hover:bg-[#60141E]"
              >
                {language === 'bn' ? 'সব ফিল্টার মুছুন' : 'Clear All Filters'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-5 sm:gap-7">
              {filtered.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  language={language}
                  isWishlisted={wishlistIds.includes(product.id)}
                  onToggleWishlist={onToggleWishlist}
                  onSelectProduct={onSelectProduct}
                  onQuickAdd={onQuickAdd}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {recentlyViewed.length > 0 && (
        <section className="mt-20 pt-12 border-t border-[#D8C9BA]">
          <h2 className="font-editorial text-2xl sm:text-3xl font-medium mb-7 text-[#33080E]">
            {t(language, 'recentlyViewed')}
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
            {recentlyViewed.map((product) => (
              <ProductCard
                key={`recent-${product.id}`}
                product={product}
                language={language}
                isWishlisted={wishlistIds.includes(product.id)}
                onToggleWishlist={onToggleWishlist}
                onSelectProduct={onSelectProduct}
                onQuickAdd={onQuickAdd}
              />
            ))}
          </div>
        </section>
      )}

      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#2E070D]/60"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-[#F5EFE8] h-full p-6 overflow-y-auto z-10 border-r border-[#D8C9BA]">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#D8C9BA]">
              <h2 className="text-xs tracking-[0.2em] uppercase font-semibold text-[#4A0D15]">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1 text-[#4A0D15]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {FilterPanel}
          </div>
        </div>
      )}
    </div>
  );
};
