import React, { useState } from 'react';
import { ArrowRight, Check, Copy, Film, Play, Star } from 'lucide-react';
import { motion } from 'motion/react';
import {
  AppView,
  BlogPost,
  Category,
  Language,
  Product,
  ProductReview,
  WebsiteSettings,
} from '../types/store';
import { t } from '../lib/i18n';
import { IMG_ATELIER, IMG_JACKET, IMG_PANJABI, IMG_SHIRT } from '../data/defaults';
import { CategoryLineIcon } from './CategoryIcons';
import { LookbookHero } from './LookbookHero';
import { ProductCard } from './ProductCard';
import { SmartImage } from './SmartImage';

interface HomeViewProps {
  language: Language;
  products: Product[];
  categories: Category[];
  reviews: ProductReview[];
  blogPosts: BlogPost[];
  websiteSettings: WebsiteSettings;
  wishlistIds: string[];
  onToggleWishlist: (id: string) => void;
  onSelectProduct: (product: Product, initialColor?: string) => void;
  onQuickAdd: (product: Product, color?: string) => void;
  onAddLookPiece: (product: Product, size: string, color: string) => void;
  onAddFullLook: (items: { product: Product; size: string; color: string }[]) => void;
  onNavigate: (view: AppView, category?: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  language,
  products,
  categories,
  reviews,
  blogPosts,
  websiteSettings,
  wishlistIds,
  onToggleWishlist,
  onSelectProduct,
  onQuickAdd,
  onAddLookPiece,
  onAddFullLook,
  onNavigate,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);

  const activeProducts = products.filter((p) => p.status === 'active');
  const activeCategories = categories
    .filter((c) => c.isActive)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const hero =
    websiteSettings.heroBanners.find((b) => b.isActive) || websiteSettings.heroBanners[0];

  const newArrivals = activeProducts.filter((p) => p.isNewArrival).slice(0, 4);
  const bestSellers = activeProducts.filter((p) => p.isBestSeller).slice(0, 4);
  const trending = activeProducts.filter((p) => p.isTrending).slice(0, 4);

  const fallbackNew = newArrivals.length ? newArrivals : activeProducts.slice(0, 4);
  const fallbackBest = bestSellers.length ? bestSellers : activeProducts.slice(0, 4);
  const fallbackTrending = trending.length ? trending : activeProducts.slice(0, 4);

  const approvedReviews = reviews.filter((r) => r.status === 'approved').slice(0, 3);

  const copyOfferCode = () => {
    const code = websiteSettings.specialOffer.couponCode;
    if (!code) return;
    navigator.clipboard?.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="bg-[#F5EFE8] text-[#33080E]">
      {/* 1. INTERACTIVE 5-LOOK EDITORIAL HERO & SHOP-THE-LOOK */}
      <LookbookHero
        language={language}
        products={products}
        heroBanner={hero}
        onAddPieceToCart={onAddLookPiece}
        onAddFullLookToCart={onAddFullLook}
        onNavigate={onNavigate}
      />

      {/* Optional Admin Custom Video Banner Showcase (shown if an uploaded .mp4 video is active) */}
      {hero?.videoUrl && hero.videoUrl.trim().length > 0 && (
        <section className="relative bg-[#3B0A11] text-[#FAF5EE] border-b border-[#D8C9BA] overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-[11px] tracking-[0.26em] uppercase text-[#D8C4B6]">
                {language === 'bn' && hero.eyebrowBn ? hero.eyebrowBn : hero.eyebrow}
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-medium">
                {language === 'bn' && hero.titleBn ? hero.titleBn : hero.title}
              </h2>
              <p className="text-sm text-[#E9DDD3] leading-relaxed">
                {language === 'bn' && hero.subtitleBn ? hero.subtitleBn : hero.subtitle}
              </p>
            </div>
            <div className="lg:col-span-7 aspect-video bg-[#4E1019] overflow-hidden">
              <video
                src={hero.videoUrl}
                poster={hero.imageUrl}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>
      )}

      {/* 2. SHOP BY CATEGORY — 14 CIRCULAR LINE-ART CATEGORIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 border-b border-[#D8C9BA]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-[11px] tracking-[0.24em] uppercase text-[#7E4D4F] font-semibold mb-2">
              {language === 'bn' ? '১৪টি স্বতন্ত্র মেন্সওয়্যার বিভাগ' : 'Curated Architecture'}
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#33080E]">
              {t(language, 'shopByCategory')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="text-xs tracking-[0.2em] uppercase text-[#4A0D15] border-b border-[#4A0D15] pb-1 self-start sm:self-auto hover:text-[#60141E]"
          >
            {language === 'bn' ? 'সবগুলো দেখুন' : 'View Full Catalog'}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
          {activeCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onNavigate('shop', cat.name)}
              className="group flex flex-col items-center text-center p-4 bg-[#FAF5EE] hover:bg-[#EAE0D4] border border-[#E5D9CD] hover:border-[#4A0D15]/40 transition-colors"
            >
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#EAE0D4] border border-[#D4C3B3] flex items-center justify-center text-[#4A0D15] group-hover:bg-[#4A0D15] group-hover:text-[#FAF5EE] group-hover:border-[#4A0D15] transition-colors duration-300 mb-3.5">
                <CategoryLineIcon iconKey={cat.iconKey} className="w-9 h-9" />
              </div>
              <span className="text-xs sm:text-sm font-medium tracking-[0.06em] text-[#33080E]">
                {language === 'bn' ? cat.nameBn : cat.name}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 3. NEW ARRIVALS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-[11px] tracking-[0.24em] uppercase text-[#7E4D4F] font-semibold mb-2">
              {language === 'bn' ? 'সর্বশেষ সংযোজন' : 'Season Release'}
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#33080E]">
              {t(language, 'newArrivals')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="inline-flex items-center gap-1.5 text-xs tracking-[0.18em] uppercase text-[#4A0D15] hover:underline underline-offset-4"
          >
            {language === 'bn' ? 'সব দেখুন' : 'Shop All'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {fallbackNew.length === 0 ? (
          <div className="border border-[#D8C9BA] bg-[#EAE0D4] p-10 text-center text-sm text-[#5C413E]">
            {language === 'bn'
              ? 'অ্যাডমিন প্যানেল থেকে প্রোডাক্ট যোগ করলে এখানে দেখা যাবে।'
              : 'No active products published yet. Sign in as Admin to publish the collection.'}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
            {fallbackNew.map((product) => (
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
      </section>

      {/* 4. FEATURED EDITORIAL COLLECTIONS */}
      <section className="bg-[#EAE0D4] border-y border-[#D8C9BA] py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10">
            <p className="text-[11px] tracking-[0.24em] uppercase text-[#7E4D4F] font-semibold mb-2">
              ORZEN EDITS
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#33080E]">
              {t(language, 'featuredCollections')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                title: language === 'bn' ? 'অভিজাত পাঞ্জাবি' : 'Bespoke Panjabi',
                sub: language === 'bn' ? 'উৎসব ও নিত্যদিনের জন্য' : 'Minimalist silk-cotton tailoring',
                category: 'Panjabi',
                img: IMG_PANJABI,
              },
              {
                title: language === 'bn' ? 'টেইলর্ড শার্টিং' : 'Egyptian Poplin Shirts',
                sub: language === 'bn' ? 'নিখুঁত অফিস ও ইভেনিং ফিট' : '120/2 double-twisted shirting',
                category: 'Shirts',
                img: IMG_SHIRT,
              },
              {
                title: language === 'bn' ? 'আউটারওয়্যার এডিট' : 'Structured Outerwear',
                sub: language === 'bn' ? 'মেরিনো উল জ্যাকেট ও কোট' : 'Brushed wool overshirts & coats',
                category: 'Jackets',
                img: IMG_JACKET,
              },
            ].map((col) => (
              <button
                key={col.category}
                type="button"
                onClick={() => onNavigate('shop', col.category)}
                className="group relative aspect-[3/4] overflow-hidden bg-[#3B0A11] text-left"
              >
                <SmartImage
                  src={col.img}
                  alt={col.title}
                  className="w-full h-full object-cover opacity-90 group-hover:scale-[1.04] transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#3B0A11]/90 via-[#3B0A11]/15 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 text-[#FAF5EE]">
                  <p className="text-[10px] tracking-[0.24em] uppercase text-[#E6D6C7] mb-1">
                    {col.sub}
                  </p>
                  <h3 className="font-editorial text-2xl font-medium mb-2">{col.title}</h3>
                  <span className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.2em] uppercase border-b border-[#FAF5EE]/65 pb-0.5">
                    {language === 'bn' ? 'সংগ্রহ দেখুন' : 'Explore'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 5. BEST SELLERS */}
      {fallbackBest.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="flex items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[11px] tracking-[0.24em] uppercase text-[#7E4D4F] font-semibold mb-2">
                {language === 'bn' ? 'সর্বাধিক পছন্দ' : 'Signature Icons'}
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#33080E]">
                {t(language, 'bestSellers')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="text-xs tracking-[0.18em] uppercase text-[#4A0D15] hover:underline underline-offset-4"
            >
              {language === 'bn' ? 'আরও দেখুন' : 'Explore'}
            </button>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
            {fallbackBest.map((product) => (
              <ProductCard
                key={`best-${product.id}`}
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

      {/* 6. SPECIAL OFFERS BANNER */}
      {websiteSettings.specialOffer?.enabled && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#641923] bg-[#3B0A11] text-[#FAF5EE] shadow-md">
            <div className="lg:col-span-7 p-8 sm:p-12 lg:p-14 flex flex-col justify-center">
              <span className="text-[11px] tracking-[0.26em] uppercase text-[#E0CBB8] mb-3">
                {websiteSettings.specialOffer.badge}
              </span>
              <h2 className="font-editorial text-3xl sm:text-4xl font-medium mb-4">
                {language === 'bn' && websiteSettings.specialOffer.titleBn
                  ? websiteSettings.specialOffer.titleBn
                  : websiteSettings.specialOffer.title}
              </h2>
              <p className="text-sm text-[#E9DDD3] max-w-xl mb-7 leading-relaxed">
                {websiteSettings.specialOffer.subtitle}
              </p>
              <div className="flex flex-wrap items-center gap-4">
                {websiteSettings.specialOffer.couponCode && (
                  <button
                    type="button"
                    onClick={copyOfferCode}
                    className="inline-flex items-center gap-2.5 px-5 py-3 border border-[#FAF5EE]/45 text-xs tracking-[0.22em] uppercase hover:bg-[#FAF5EE] hover:text-[#4A0D15] transition-colors"
                  >
                    <span>CODE: {websiteSettings.specialOffer.couponCode}</span>
                    {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('shop')}
                  className="px-6 py-3 bg-[#FAF5EE] text-[#4A0D15] text-xs tracking-[0.22em] uppercase font-semibold hover:bg-[#EFE7DF]"
                >
                  {t(language, 'shopNow')}
                </button>
              </div>
            </div>
            <div className="lg:col-span-5 min-h-[260px] bg-[#4E1019]">
              <SmartImage
                src={websiteSettings.specialOffer.imageUrl || IMG_ATELIER}
                alt="ORZEN Special Offer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>
      )}

      {/* 7. TRENDING PRODUCTS */}
      {fallbackTrending.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="flex items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[11px] tracking-[0.24em] uppercase text-[#7E4D4F] font-semibold mb-2">
                {language === 'bn' ? 'জনপ্রিয় পছন্দ' : 'Most Requested'}
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#33080E]">
                {t(language, 'trendingNow')}
              </h2>
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
            {fallbackTrending.map((product) => (
              <ProductCard
                key={`trend-${product.id}`}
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

      {/* 8. BRAND STORY / OUR PHILOSOPHY */}
      <section className="bg-[#EAE0D4] border-y border-[#D8C9BA] py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 aspect-[4/3] overflow-hidden border border-[#D8C9BA]">
            <SmartImage
              src={IMG_ATELIER}
              alt="ORZEN Atelier Craftsmanship"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-6 lg:pl-8 space-y-5">
            <p className="text-[11px] tracking-[0.26em] uppercase text-[#7E4D4F] font-semibold">
              ORZEN — THE ART OF STYLE
            </p>
            <h2 className="font-editorial text-3xl sm:text-5xl font-medium leading-tight text-[#33080E]">
              {t(language, 'ourPhilosophy')}
            </h2>
            <p className="text-sm sm:text-base text-[#5C413E] leading-relaxed">
              {language === 'bn'
                ? 'ORZEN বিশ্বাস করে সত্যিকারের অভিজাত স্টাইল কোনো অস্থায়ী ট্রেন্ড নয়, বরং নিখুঁত কাটিং, উন্নত কাপড় এবং সময়ের সাথে মানানসই পরিচ্ছন্ন ডিজাইনের সমন্বয়।'
                : 'Founded in Dhaka, ORZEN is built on architectural restraint: clean lines, honest natural textiles, and timeless sophistication engineered for the modern South Asian gentleman.'}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('philosophy')}
                className="inline-flex items-center gap-2 px-6 py-3 border border-[#4A0D15] text-[#4A0D15] text-xs tracking-[0.22em] uppercase hover:bg-[#4A0D15] hover:text-[#FAF5EE] transition-colors"
              >
                {language === 'bn' ? 'আমাদের দর্শন পড়ুন' : 'Read Our Story'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('journal')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#4A0D15] text-[#FAF5EE] text-xs tracking-[0.22em] uppercase hover:bg-[#60141E] transition-colors"
              >
                <Film className="w-4 h-4" />
                {language === 'bn' ? 'জার্নাল ও ভিডিও' : 'Journal & Films'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 8B. ORZEN JOURNAL & VIDEO BLOG PREVIEW */}
      {blogPosts.filter((p) => p.status === 'published').length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[11px] tracking-[0.24em] uppercase text-[#7E4D4F] font-semibold mb-2">
                {language === 'bn' ? 'লুকবুক ফিল্ম ও স্টাইল গাইড' : 'ORZEN Editorial Journal'}
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#33080E]">
                {language === 'bn' ? 'ভিডিও স্টোরি ও ব্লগ' : 'Films & Style Stories'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('journal')}
              className="inline-flex items-center gap-1.5 text-xs tracking-[0.18em] uppercase text-[#4A0D15] border-b border-[#4A0D15] pb-1 self-start sm:self-auto hover:text-[#60141E]"
            >
              {language === 'bn' ? 'সবগুলো দেখুন' : 'Explore Journal'}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {blogPosts
              .filter((p) => p.status === 'published')
              .slice(0, 3)
              .map((post) => {
                const hasVideo = Boolean(post.videoUrl && post.videoUrl.trim());
                return (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => onNavigate('journal')}
                    className="group border border-[#D8C9BA] bg-[#FAF5EE] text-left flex flex-col hover:border-[#4A0D15] transition-colors"
                  >
                    <div className="relative aspect-[16/10] w-full bg-[#3B0A11] overflow-hidden">
                      <SmartImage
                        src={post.coverImageUrl || IMG_ATELIER}
                        alt={post.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                      />
                      {hasVideo && (
                        <div className="absolute inset-0 bg-[#3B0A11]/25 flex items-center justify-center">
                          <span className="w-11 h-11 rounded-full bg-[#FAF5EE] text-[#4A0D15] flex items-center justify-center shadow-md">
                            <Play className="w-4 h-4 ml-0.5" />
                          </span>
                        </div>
                      )}
                      <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#4A0D15] text-[#FAF5EE] text-[10px] tracking-[0.16em] uppercase">
                        {post.category}
                      </span>
                    </div>
                    <div className="p-5 space-y-2">
                      <h3 className="font-editorial text-xl font-medium leading-snug text-[#33080E] group-hover:underline underline-offset-4">
                        {language === 'bn' && post.titleBn ? post.titleBn : post.title}
                      </h3>
                      <p className="text-xs text-[#5C413E] line-clamp-2 leading-relaxed">
                        {language === 'bn' && post.excerptBn ? post.excerptBn : post.excerpt}
                      </p>
                    </div>
                  </button>
                );
              })}
          </div>
        </section>
      )}

      {/* 9. CUSTOMER REVIEWS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="mb-10">
          <p className="text-[11px] tracking-[0.24em] uppercase text-[#7E4D4F] font-semibold mb-2">
            VERIFIED FEEDBACK
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#33080E]">
            {t(language, 'customerReviews')}
          </h2>
        </div>

        {approvedReviews.length === 0 ? (
          <div className="border border-[#D8C9BA] bg-[#EAE0D4] p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-[#5C413E]">
              {language === 'bn'
                ? 'যে কোনো প্রোডাক্ট পেজে গিয়ে আপনার প্রথম রিভিউ দিন — অ্যাডমিন অনুমোদনের পর এখানে প্রদর্শিত হবে।'
                : 'Approved customer reviews appear here once submitted on any product page and verified by our studio.'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="px-5 py-2.5 bg-[#4A0D15] text-[#FAF5EE] text-xs tracking-[0.18em] uppercase shrink-0 hover:bg-[#60141E]"
            >
              {t(language, 'exploreCollection')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {approvedReviews.map((review) => (
              <div
                key={review.id}
                className="border border-[#D8C9BA] bg-[#FAF5EE] p-7 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center gap-1 mb-4">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`w-3.5 h-3.5 ${
                          idx < review.rating ? 'fill-[#4A0D15] text-[#4A0D15]' : 'text-[#D4C8BC]'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-sm text-[#4A3938] leading-relaxed">“{review.comment}”</p>
                </div>
                <div className="pt-4 border-t border-[#E5D9CD] text-xs">
                  <p className="font-semibold text-[#33080E]">{review.customerName}</p>
                  <p className="text-[#7D6B69]">{review.productName}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
