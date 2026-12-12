import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Truck,
  Upload,
} from 'lucide-react';
import { addDoc, collection } from 'firebase/firestore';
import { isLightHexColor, resolveColorHex } from '../lib/colors';
import { auth, db, uploadReviewImageFile } from '../lib/firebase';
import { formatBDT, t } from '../lib/i18n';
import {
  Language,
  Product,
  ProductReview,
  WebsiteSettings,
} from '../types/store';
import { ProductCard } from './ProductCard';
import { SmartImage } from './SmartImage';

interface ProductDetailViewProps {
  product: Product;
  initialColor?: string;
  language: Language;
  allProducts: Product[];
  reviews: ProductReview[];
  websiteSettings: WebsiteSettings;
  wishlistIds: string[];
  recentlyViewedIds: string[];
  onBack: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, size: string, color: string, quantity: number) => void;
  onBuyNow: (product: Product, size: string, color: string, quantity: number) => void;
  onWhatsAppDirectOrder: (
    product: Product,
    size: string,
    color: string,
    quantity: number
  ) => void;
  onSelectProduct: (p: Product, initialColor?: string) => void;
  onQuickAdd: (p: Product, color?: string) => void;
  onReviewSubmitted: (review: ProductReview) => void;
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  product,
  initialColor,
  language,
  allProducts,
  reviews,
  websiteSettings,
  wishlistIds,
  recentlyViewedIds,
  onBack,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onWhatsAppDirectOrder,
  onSelectProduct,
  onQuickAdd,
  onReviewSubmitted,
}) => {
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [manualGalleryImg, setManualGalleryImg] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState(product.sizes?.[0] || 'M');
  const [selectedColor, setSelectedColor] = useState(
    (initialColor && product.colors?.includes(initialColor) ? initialColor : product.colors?.[0]) ||
      'Obsidian Black'
  );
  const [quantity, setQuantity] = useState(1);

  const [reviewerName, setReviewerName] = useState(auth.currentUser?.displayName || '');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewImageUrl, setReviewImageUrl] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);

  useEffect(() => {
    setActiveImgIdx(0);
    setManualGalleryImg(null);
    setSelectedSize(product.sizes?.[0] || 'Standard');
    const resolvedColor =
      initialColor && product.colors?.includes(initialColor)
        ? initialColor
        : product.colors?.[0] || 'Standard';
    setSelectedColor(resolvedColor);
    setQuantity(1);
  }, [product, initialColor]);

  const effectivePrice =
    product.salePrice && product.salePrice > 0 && product.salePrice < product.regularPrice
      ? product.salePrice
      : product.regularPrice;
  const hasDiscount = effectivePrice < product.regularPrice;
  const outOfStock = product.stock <= 0;
  const isWishlisted = wishlistIds.includes(product.id);

  const productReviews = useMemo(
    () =>
      reviews.filter(
        (r) =>
          r.productId === product.id &&
          (r.status === 'approved' ||
            (auth.currentUser && r.userId === auth.currentUser.uid))
      ),
    [reviews, product.id]
  );

  const relatedProducts = useMemo(
    () =>
      allProducts
        .filter((p) => p.status === 'active' && p.id !== product.id && p.category === product.category)
        .slice(0, 4),
    [allProducts, product]
  );

  const recentlyViewed = useMemo(
    () =>
      recentlyViewedIds
        .filter((id) => id !== product.id)
        .map((id) => allProducts.find((p) => p.id === id && p.status === 'active'))
        .filter((p): p is Product => Boolean(p))
        .slice(0, 4),
    [recentlyViewedIds, allProducts, product.id]
  );

  const handleReviewImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const url = await uploadReviewImageFile(file);
      setReviewImageUrl(url);
    } catch {
      setReviewNotice(
        language === 'bn'
          ? 'ছবি আপলোড করতে সমস্যা হয়েছে।'
          : 'Could not upload review image.'
      );
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewerName.trim() || !reviewComment.trim()) return;
    setSubmittingReview(true);
    setReviewNotice(null);
    const payload = {
      productId: product.id,
      productName: product.name,
      userId: auth.currentUser?.uid || null,
      customerName: reviewerName.trim(),
      rating: reviewRating,
      comment: reviewComment.trim(),
      images: reviewImageUrl ? [reviewImageUrl] : [],
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
    };
    try {
      const docRef = await addDoc(collection(db, 'reviews'), payload);
      onReviewSubmitted({ id: docRef.id, ...payload });
      setReviewComment('');
      setReviewImageUrl('');
      setReviewNotice(
        language === 'bn'
          ? 'আপনার রিভিউ জমা হয়েছে। অ্যাডমিন অনুমোদনের পর সবাই দেখতে পারবেন।'
          : 'Thank you. Your review has been submitted for moderation.'
      );
    } catch {
      setReviewNotice(
        language === 'bn' ? 'রিভিউ জমা দেওয়া যায়নি।' : 'Failed to submit review.'
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.sku,
    description: product.description,
    image: product.images,
    brand: { '@type': 'Brand', name: 'ORZEN' },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'BDT',
      price: effectivePrice,
      availability:
        product.stock > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
    },
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 text-[#33080E]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />

      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs tracking-[0.2em] uppercase text-[#5D413E] hover:text-[#4A0D15] font-medium mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        {language === 'bn' ? 'কালেকশনে ফিরুন' : 'Back to Collection'}
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-[3/4] w-full bg-[#EAE0D4] border border-[#D8C9BA] overflow-hidden">
            <SmartImage
              src={
                manualGalleryImg ||
                (selectedColor && product.colorImages?.[selectedColor]) ||
                product.images?.[activeImgIdx] ||
                product.images?.[0]
              }
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>
          {product.images && product.images.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
              {product.images.map((img, i) => {
                const currentlyShown =
                  manualGalleryImg ||
                  (selectedColor && product.colorImages?.[selectedColor]) ||
                  product.images?.[activeImgIdx] ||
                  product.images?.[0];
                const isActiveThumb = currentlyShown === img && (manualGalleryImg ? activeImgIdx === i : true);
                return (
                  <button
                    key={`${img}-${i}`}
                    type="button"
                    onClick={() => {
                      setActiveImgIdx(i);
                      setManualGalleryImg(img);
                    }}
                    className={`aspect-[3/4] border bg-[#EAE0D4] overflow-hidden ${
                      isActiveThumb ? 'border-[#4A0D15] ring-1 ring-[#4A0D15]' : 'border-[#D8C9BA]'
                    }`}
                  >
                    <SmartImage src={img} alt={`${product.name} ${i + 1}`} className="w-full h-full object-cover" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="border-b border-[#D8C9BA] pb-5">
            <div className="flex items-center justify-between text-[11px] tracking-[0.2em] uppercase text-[#4A0D15] font-semibold mb-2">
              <span>{product.category}</span>
              <span className="tabular-nums text-[#7D6360]">SKU: {product.sku}</span>
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#33080E] mb-3">
              {language === 'bn' && product.nameBn ? product.nameBn : product.name}
            </h1>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-baseline gap-3 tabular-nums">
                <span className="text-2xl font-semibold text-[#4A0D15]">
                  {formatBDT(effectivePrice)}
                </span>
                {hasDiscount && (
                  <span className="text-base text-[#7D6360] line-through">
                    {formatBDT(product.regularPrice)}
                  </span>
                )}
              </div>
              <span
                className={`text-xs tracking-[0.14em] uppercase font-semibold ${
                  outOfStock ? 'text-[#7D6360]' : 'text-[#4A0D15]'
                }`}
              >
                {outOfStock
                  ? t(language, 'outOfStock')
                  : `${t(language, 'inStock')} (${product.stock})`}
              </span>
            </div>
          </div>

          <p className="text-sm text-[#5D413E] leading-relaxed">
            {language === 'bn' && product.descriptionBn ? product.descriptionBn : product.description}
          </p>

          {product.colors && product.colors.length > 0 && (
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <p className="text-xs tracking-[0.18em] uppercase font-semibold text-[#33080E]">
                  {language === 'bn' ? 'রং / কালার' : 'Color'}:{' '}
                  <span className="font-normal text-[#4A0D15]">{selectedColor}</span>
                </p>
                {product.colors.length > 1 && (
                  <span className="text-[11px] text-[#7D6360]">
                    {language === 'bn'
                      ? `${product.colors.length}টি কালার আছে`
                      : `${product.colors.length} colors available`}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2.5">
                {product.colors.map((c) => {
                  const hex = resolveColorHex(c, product.colorHexes);
                  const light = isLightHexColor(hex);
                  const isActive = selectedColor === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setSelectedColor(c);
                        setManualGalleryImg(null);
                        const mapped = product.colorImages?.[c];
                        if (mapped && product.images) {
                          const idx = product.images.indexOf(mapped);
                          if (idx >= 0) setActiveImgIdx(idx);
                        }
                      }}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs border transition-all ${
                        isActive
                          ? 'bg-[#4A0D15] text-[#FAF5EE] border-[#4A0D15] ring-1 ring-[#4A0D15] ring-offset-1 ring-offset-[#F5EFE8] font-medium'
                          : 'bg-[#FAF5EE] text-[#33080E] border-[#D8C9BA] hover:border-[#4A0D15]'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full shrink-0 border ${
                          light ? 'border-[#C5B7AB]' : isActive ? 'border-[#FAF5EE]/60' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                      <span>{c}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {product.sizes && product.sizes.length > 0 && (
            <div>
              <p className="text-xs tracking-[0.18em] uppercase font-semibold mb-2.5 text-[#33080E]">
                {language === 'bn' ? 'সাইজ' : 'Size'}: <span className="font-normal text-[#5D413E]">{selectedSize}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSize(s)}
                    className={`min-w-[48px] px-3.5 py-2 text-xs border transition-colors ${
                      selectedSize === s
                        ? 'bg-[#4A0D15] text-[#FAF5EE] border-[#4A0D15] font-semibold'
                        : 'bg-[#FAF5EE] text-[#33080E] border-[#D8C9BA] hover:border-[#4A0D15]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="flex items-center border border-[#D8C9BA] bg-[#FAF5EE]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-3 hover:bg-[#EAE0D4]"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  className="p-3 hover:bg-[#EAE0D4]"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => onAddToCart(product, selectedSize, selectedColor, quantity)}
                className="flex-1 py-3.5 bg-[#4A0D15] text-[#FAF5EE] text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#60141E] disabled:opacity-40 flex items-center justify-center gap-2 transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                {t(language, 'addToCart')}
              </button>

              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                className="p-3.5 border border-[#D8C9BA] bg-[#FAF5EE] hover:border-[#4A0D15] transition-colors"
                aria-label="Toggle wishlist"
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#4A0D15] text-[#4A0D15]' : 'text-[#4A0D15]'}`} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => onBuyNow(product, selectedSize, selectedColor, quantity)}
                className="py-3.5 border border-[#4A0D15] bg-[#EAE0D4] text-[#4A0D15] text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#4A0D15] hover:text-[#FAF5EE] transition-colors disabled:opacity-40"
              >
                {t(language, 'buyNow')}
              </button>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => onWhatsAppDirectOrder(product, selectedSize, selectedColor, quantity)}
                className="py-3.5 border border-[#4A0D15] bg-[#FAF5EE] text-[#4A0D15] text-xs tracking-[0.18em] uppercase font-semibold hover:bg-[#4A0D15] hover:text-[#FAF5EE] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-40"
              >
                <MessageCircle className="w-4 h-4" />
                {t(language, 'orderViaWhatsapp')}
              </button>
            </div>
          </div>

          <div className="border-t border-[#D8C9BA] pt-5 space-y-3 text-xs text-[#5D413E]">
            <div className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 text-[#4A0D15] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#33080E] mb-0.5">
                  {language === 'bn' ? 'ডেলিভারি নীতিমালা' : 'Delivery & Dispatch'}
                </p>
                <p>{websiteSettings.deliveryPolicy}</p>
              </div>
            </div>
            <div className="pl-6">
              <p className="font-semibold text-[#33080E] mb-0.5">
                {language === 'bn' ? 'রিটার্ন ও এক্সচেঞ্জ' : 'Returns & Exchanges'}
              </p>
              <p>{websiteSettings.returnPolicy}</p>
            </div>
          </div>
        </div>
      </div>

      <section className="mt-20 pt-14 border-t border-[#D8C9BA] grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5">
          <h2 className="font-editorial text-3xl font-medium mb-3 text-[#33080E]">
            {t(language, 'customerReviews')}
          </h2>
          <p className="text-sm text-[#5D413E] mb-6">
            {language === 'bn'
              ? 'এই প্রোডাক্ট সম্পর্কে আপনার অভিজ্ঞতা শেয়ার করুন।'
              : 'Share your tailoring fit and fabric impression with fellow clients.'}
          </p>

          <form onSubmit={handleSubmitReview} className="space-y-4 border border-[#D8C9BA] bg-[#EAE0D4] p-6">
            <div>
              <label className="block text-[11px] tracking-[0.18em] uppercase font-semibold mb-1.5 text-[#33080E]">
                {language === 'bn' ? 'আপনার নাম' : 'Your Name'}
              </label>
              <input
                type="text"
                required
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#FAF5EE] border border-[#D8C9BA] text-sm focus:outline-none focus:border-[#4A0D15]"
              />
            </div>

            <div>
              <label className="block text-[11px] tracking-[0.18em] uppercase font-semibold mb-1.5 text-[#33080E]">
                {language === 'bn' ? 'রেটিং' : 'Rating'}
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setReviewRating(num)}
                    className="p-1"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        num <= reviewRating ? 'fill-[#4A0D15] text-[#4A0D15]' : 'text-[#C5B7AB]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] tracking-[0.18em] uppercase font-semibold mb-1.5 text-[#33080E]">
                {language === 'bn' ? 'রিভিউ' : 'Comment'}
              </label>
              <textarea
                rows={3}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#FAF5EE] border border-[#D8C9BA] text-sm focus:outline-none focus:border-[#4A0D15]"
              />
            </div>

            <div>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 border border-[#D8C9BA] bg-[#FAF5EE] text-xs cursor-pointer hover:border-[#4A0D15]">
                <Upload className="w-3.5 h-3.5" />
                {uploadingImg
                  ? 'Uploading...'
                  : language === 'bn'
                    ? 'ছবি যুক্ত করুন (ঐচ্ছিক)'
                    : 'Attach Photo (Optional)'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleReviewImageChange}
                  className="hidden"
                />
              </label>
              {reviewImageUrl && (
                <img
                  src={reviewImageUrl}
                  alt="Review preview"
                  className="mt-2 h-16 w-16 object-cover border border-[#D8C9BA]"
                />
              )}
            </div>

            <button
              type="submit"
              disabled={submittingReview}
              className="w-full py-3 bg-[#4A0D15] text-[#FAF5EE] text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#60141E] disabled:opacity-50 transition-colors"
            >
              {submittingReview
                ? 'Submitting...'
                : language === 'bn'
                  ? 'রিভিউ পাঠান'
                  : 'Submit Review'}
            </button>

            {reviewNotice && <p className="text-xs text-[#4A0D15] font-medium">{reviewNotice}</p>}
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {productReviews.length === 0 ? (
            <div className="border border-[#D8C9BA] bg-[#FAF5EE] p-8 text-sm text-[#7D6360]">
              {language === 'bn'
                ? 'এই প্রোডাক্টের জন্য এখনো কোনো রিভিউ অনুমোদিত হয়নি।'
                : 'No published reviews for this piece yet.'}
            </div>
          ) : (
            productReviews.map((r) => (
              <div key={r.id} className="border border-[#D8C9BA] bg-[#FAF5EE] p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < r.rating ? 'fill-[#4A0D15] text-[#4A0D15]' : 'text-[#D4C8BC]'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-[#7D6360]">
                    {r.status === 'pending' ? 'Pending Moderation' : new Date(r.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm text-[#5D413E] leading-relaxed">{r.comment}</p>
                {r.images && r.images.length > 0 && (
                  <div className="flex gap-2">
                    {r.images.map((img, idx) => (
                      <SmartImage
                        key={idx}
                        src={img}
                        alt="Customer photo"
                        className="w-16 h-16 object-cover border border-[#D8C9BA]"
                      />
                    ))}
                  </div>
                )}
                <p className="text-xs font-semibold text-[#4A0D15]">{r.customerName}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {relatedProducts.length > 0 && (
        <section className="mt-20 pt-14 border-t border-[#D8C9BA]">
          <h2 className="font-editorial text-2xl sm:text-3xl font-medium mb-8 text-[#33080E]">
            {t(language, 'relatedProducts')}
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
            {relatedProducts.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                language={language}
                isWishlisted={wishlistIds.includes(item.id)}
                onToggleWishlist={onToggleWishlist}
                onSelectProduct={onSelectProduct}
                onQuickAdd={onQuickAdd}
              />
            ))}
          </div>
        </section>
      )}

      {recentlyViewed.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#D8C9BA]">
          <h2 className="font-editorial text-2xl sm:text-3xl font-medium mb-8 text-[#33080E]">
            {t(language, 'recentlyViewed')}
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
            {recentlyViewed.map((item) => (
              <ProductCard
                key={`pdp-recent-${item.id}`}
                product={item}
                language={language}
                isWishlisted={wishlistIds.includes(item.id)}
                onToggleWishlist={onToggleWishlist}
                onSelectProduct={onSelectProduct}
                onQuickAdd={onQuickAdd}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
