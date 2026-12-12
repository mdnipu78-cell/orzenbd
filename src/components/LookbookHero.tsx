import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { IMG_HERO, LOOKBOOK_LOOKS } from '../data/defaults';
import { formatBDT } from '../lib/i18n';
import { AppView, HeroBanner, Language, LookbookOutfit, LookbookPiece, Product } from '../types/store';

interface LookbookHeroProps {
  language: Language;
  products: Product[];
  heroBanner?: HeroBanner;
  onAddPieceToCart: (product: Product, size: string, color: string) => void;
  onAddFullLookToCart: (items: { product: Product; size: string; color: string }[]) => void;
  onNavigate: (view: AppView, category?: string) => void;
}

function pieceToProduct(piece: LookbookPiece, catalog: Product[]): Product {
  const matched = catalog.find(
    (p) => p.slug === piece.productSlug || p.sku === piece.sku
  );
  if (matched) return matched;
  return {
    id: `lookbook-${piece.id}`,
    name: piece.name,
    nameBn: piece.nameBn,
    slug: piece.productSlug,
    description: `${piece.name} from the curated ORZEN Lookbook Archive.`,
    descriptionBn: piece.nameBn,
    category: piece.category,
    regularPrice: piece.regularPrice,
    salePrice: piece.price < piece.regularPrice ? piece.price : undefined,
    sku: piece.sku,
    status: 'active',
    stock: 20,
    sizes: piece.sizes,
    colors: [piece.color],
    images: [piece.imageUrl],
    rating: 4.9,
    reviewCount: 0,
    salesCount: 0,
    createdAt: new Date().toISOString(),
  };
}

export const LookbookHero: React.FC<LookbookHeroProps> = ({
  language,
  products,
  heroBanner,
  onAddPieceToCart,
  onAddFullLookToCart,
  onNavigate,
}) => {
  const looks = React.useMemo(() => {
    if (heroBanner?.imageUrl && heroBanner.imageUrl !== IMG_HERO) {
      return LOOKBOOK_LOOKS.map((lk, idx) =>
        idx === 1 ? { ...lk, imageUrl: heroBanner.imageUrl } : lk
      );
    }
    return LOOKBOOK_LOOKS;
  }, [heroBanner?.imageUrl]);
  const [activeIndex, setActiveIndex] = useState(1); // Start with Look 2 centered, flanked by Look 1 & Look 3+
  const [isPaused, setIsPaused] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedPieceId, setSelectedPieceId] = useState<string | null>(null);
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const touchStartX = useRef<number | null>(null);

  const activeLook: LookbookOutfit = looks[activeIndex] || looks[0];

  // Auto-cycle smoothly when idle and modal is closed
  useEffect(() => {
    if (isPaused || modalOpen) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % looks.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isPaused, modalOpen, looks.length]);

  // Reset selected piece & initialize default sizes whenever opening or switching look in modal
  useEffect(() => {
    const defaults: Record<string, string> = {};
    activeLook.pieces.forEach((p) => {
      defaults[p.id] = p.sizes[Math.min(1, p.sizes.length - 1)] || p.sizes[0] || 'M';
    });
    setSelectedSizes(defaults);
    setSelectedPieceId(null);
    setAddedIds({});
  }, [activeLook]);

  const stepLook = (delta: number) => {
    setActiveIndex((prev) => (prev + delta + looks.length) % looks.length);
  };

  const openLookModal = (idx?: number) => {
    if (typeof idx === 'number') {
      setActiveIndex(idx);
    }
    setSelectedPieceId(null);
    setModalOpen(true);
  };

  const activePiece =
    activeLook.pieces.find((p) => p.id === selectedPieceId) || null;

  const fullLookTotal = activeLook.pieces.reduce((sum, p) => sum + p.price, 0);

  const handleAddSinglePiece = (piece: LookbookPiece) => {
    const chosenSize = selectedSizes[piece.id] || piece.sizes[0] || 'M';
    const prod = pieceToProduct(piece, products);
    onAddPieceToCart(prod, chosenSize, piece.color);
    setAddedIds((prev) => ({ ...prev, [piece.id]: true }));
    window.setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [piece.id]: false }));
    }, 1800);
  };

  const handleAddFullLook = () => {
    const bundle = activeLook.pieces.map((piece) => ({
      product: pieceToProduct(piece, products),
      size: selectedSizes[piece.id] || piece.sizes[0] || 'M',
      color: piece.color,
    }));
    onAddFullLookToCart(bundle);
    setModalOpen(false);
  };

  // Circular offset (-2, -1, 0, +1, +2) so all 5 looks stay symmetrically arrayed around center
  const getRelativeOffset = (idx: number) => {
    let diff = idx - activeIndex;
    const half = Math.floor(looks.length / 2);
    if (diff > half) diff -= looks.length;
    if (diff < -half) diff += looks.length;
    return diff;
  };

  return (
    <>
      <section
        className="relative overflow-hidden border-b border-[#E4DCD3] bg-gradient-to-b from-[#EAE1D8] via-[#F4EFE9] to-[#E5DBD0] select-none"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
          setIsPaused(true);
        }}
        onTouchEnd={(e) => {
          const endX = e.changedTouches[0]?.clientX ?? null;
          if (touchStartX.current !== null && endX !== null) {
            const dx = endX - touchStartX.current;
            if (dx > 40) stepLook(-1);
            else if (dx < -40) stepLook(1);
          }
          touchStartX.current = null;
          setIsPaused(false);
        }}
      >
        {/* Subtle Editorial Backdrop Watermark */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.span
              key={activeLook.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 0.45, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.45 }}
              className="font-sans font-semibold lowercase tracking-[-0.04em] text-[#C5B7AB] text-[96px] sm:text-[150px] lg:text-[210px] leading-none -mt-12"
            >
              {activeLook.watermarkWord}
            </motion.span>
          </AnimatePresence>
        </div>

        {/* Interactive 5-Model Editorial Stage */}
        <div className="relative max-w-[1440px] mx-auto px-4 sm:px-8 pt-6 pb-8 sm:pt-8 sm:pb-10">
          {/* Top micro badge */}
          <div className="relative z-20 flex items-center justify-between mb-2 sm:mb-4">
            <span className="text-[10px] sm:text-[11px] tracking-[0.26em] uppercase text-[#5C4948] font-medium">
              {language === 'bn'
                ? heroBanner?.eyebrowBn || 'অরজেন সিগনেচার লুকবুক · ২০২৬'
                : heroBanner?.eyebrow || 'ORZEN SIGNATURE LOOKBOOK'}
            </span>
            <button
              type="button"
              onClick={() => openLookModal(activeIndex)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#2B090C] text-[#FAF8F5] text-[10px] tracking-[0.2em] uppercase font-medium hover:bg-[#421116] transition-colors"
            >
              <Sparkles className="w-3 h-3" />
              {language === 'bn' ? 'এই লুক দেখুন' : 'In this look'}
            </button>
          </div>

          {/* Horizontal Lineup Canvas */}
          <div className="relative h-[430px] sm:h-[520px] lg:h-[580px] flex items-center justify-center">
            {looks.map((look, idx) => {
              const offset = getRelativeOffset(idx);
              const isCenter = offset === 0;
              const abs = Math.abs(offset);

              // Responsive positioning & depth-of-field styling matching video 00:00–00:04
              const xPercent = offset * 82;
              const scale = isCenter ? 1 : abs === 1 ? 0.84 : 0.72;
              const zIndex = isCenter ? 30 : abs === 1 ? 20 : 10;
              const opacity = isCenter ? 1 : abs === 1 ? 0.92 : 0.75;
              const blurClass = isCenter
                ? 'blur-0'
                : abs === 1
                  ? 'blur-[0.6px]'
                  : 'blur-[1.2px]';

              return (
                <motion.button
                  key={look.id}
                  type="button"
                  onClick={() => {
                    if (isCenter) {
                      openLookModal(idx);
                    } else {
                      setActiveIndex(idx);
                    }
                  }}
                  initial={false}
                  animate={{
                    x: `${xPercent}%`,
                    y: '-50%',
                    scale,
                    opacity,
                    zIndex,
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 230,
                    damping: 26,
                  }}
                  aria-label={
                    isCenter
                      ? `Shop ${look.title}`
                      : `Focus ${look.title}`
                  }
                  className={`group absolute top-1/2 w-[235px] sm:w-[270px] lg:w-[310px] aspect-[3/4.2] focus:outline-none ${blurClass}`}
                  style={{ zIndex }}
                >
                  <div
                    className={`relative w-full h-full overflow-hidden transition-all duration-300 ${
                      isCenter
                        ? 'shadow-[0_24px_60px_rgba(43,9,12,0.22)] ring-1 ring-[#2B090C]/20'
                        : 'shadow-[0_12px_30px_rgba(43,9,12,0.1)]'
                    }`}
                  >
                    <img
                      src={look.imageUrl}
                      alt={language === 'bn' ? look.titleBn : look.title}
                      loading={isCenter || abs === 1 ? 'eager' : 'lazy'}
                      decoding="async"
                      className="w-full h-full object-cover object-top"
                    />
                    {/* Soft studio floor blend at bottom */}
                    <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#23070A]/30 via-transparent to-transparent pointer-events-none" />

                    {/* Center Look Interactive Cue */}
                    {isCenter && (
                      <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 bg-[#FAF8F5]/95 backdrop-blur-sm px-3 py-2 text-[#2B090C] border border-[#E4DCD3] shadow-md group-hover:bg-[#2B090C] group-hover:text-[#FAF8F5] group-hover:border-[#2B090C] transition-colors">
                        <div className="text-left min-w-0">
                          <p className="text-[9px] tracking-[0.18em] uppercase opacity-75 truncate">
                            {look.pieces.length}{' '}
                            {language === 'bn' ? 'টি পোশাক' : 'pieces in look'}
                          </p>
                          <p className="text-[11px] font-semibold tracking-[0.04em] truncate">
                            {language === 'bn' ? 'ক্লিক করে কিনুন' : 'Tap to shop look'}
                          </p>
                        </div>
                        <span className="w-6 h-6 bg-[#2B090C] text-[#FAF8F5] group-hover:bg-[#FAF8F5] group-hover:text-[#2B090C] flex items-center justify-center shrink-0 transition-colors">
                          <Plus className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    )}
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Bottom Controls Bar (Exact video 00:00–00:04 structure) */}
          <div className="relative z-30 mt-3 sm:mt-4 grid grid-cols-1 lg:grid-cols-12 items-end gap-5">
            {/* Bottom-Left Headline & Copy */}
            <div className="lg:col-span-4 space-y-1 text-center lg:text-left">
              <h1 className="font-editorial text-2xl sm:text-3xl lg:text-4xl font-medium text-[#2B090C] leading-tight">
                {language === 'bn'
                  ? heroBanner?.titleBn || 'পাঁচটি লুক, একটি স্টাইল হাউস।'
                  : heroBanner?.title || 'Five looks, one atelier.'}
              </h1>
              <p className="text-xs sm:text-sm text-[#5C4948]">
                {language === 'bn'
                  ? heroBanner?.subtitleBn || 'স্লাইড করে লুক দেখুন। ক্লিক করে প্রতিটি পোশাক কিনুন।'
                  : heroBanner?.subtitle || 'Scroll the lineup. Tap a look to shop the pieces.'}
              </p>
            </div>

            {/* Bottom-Center Thumbnail Strip */}
            <div className="lg:col-span-4 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => stepLook(-1)}
                className="w-8 h-8 flex items-center justify-center bg-[#FAF8F5]/90 border border-[#D4C8BC] text-[#2B090C] hover:bg-[#2B090C] hover:text-[#FAF8F5] transition-colors"
                aria-label="Previous look"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center gap-1.5 bg-[#FAF8F5]/80 backdrop-blur-sm p-1.5 border border-[#D4C8BC]">
                {looks.map((look, idx) => {
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={look.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`Select look ${idx + 1}`}
                      className={`relative w-8 h-11 sm:w-9 sm:h-12 overflow-hidden transition-all ${
                        active
                          ? 'ring-2 ring-[#2B090C] scale-105 opacity-100'
                          : 'opacity-65 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={look.imageUrl}
                        alt={look.title}
                        className="w-full h-full object-cover object-top"
                      />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => stepLook(1)}
                className="w-8 h-8 flex items-center justify-center bg-[#FAF8F5]/90 border border-[#D4C8BC] text-[#2B090C] hover:bg-[#2B090C] hover:text-[#FAF8F5] transition-colors"
                aria-label="Next look"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Bottom-Right Primary Storefront CTAs */}
            <div className="lg:col-span-4 flex items-center justify-center lg:justify-end gap-3">
              <button
                type="button"
                onClick={() => openLookModal(activeIndex)}
                className="px-5 py-2.5 bg-[#2B090C] text-[#FAF8F5] text-[11px] tracking-[0.2em] uppercase font-semibold hover:bg-[#421116] transition-colors inline-flex items-center gap-2"
              >
                {language === 'bn' ? 'লুকটি কিনুন' : heroBanner?.primaryCtaText || 'Shop This Look'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('shop')}
                className="px-5 py-2.5 bg-[#FAF8F5]/90 border border-[#2B090C] text-[#2B090C] text-[11px] tracking-[0.2em] uppercase font-medium hover:bg-[#2B090C] hover:text-[#FAF8F5] transition-colors"
              >
                {language === 'bn' ? 'সব কালেকশন' : heroBanner?.secondaryCtaText || 'All Collection'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE "IN THIS LOOK" SPLIT-SCREEN MODAL */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-[#1A0507]/80 backdrop-blur-[2px] flex items-center justify-center sm:p-4 lg:p-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 12 }}
              transition={{ duration: 0.25 }}
              className="relative w-full h-full sm:h-[90vh] max-w-6xl bg-[#FAF8F5] overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-2xl"
            >
              {/* LEFT: Zoomable Model Photo + Interactive Garment Hotspots */}
              <div className="lg:col-span-6 relative bg-gradient-to-b from-[#EAE1D8] via-[#F4EFE9] to-[#E5DBD0] overflow-hidden flex items-center justify-center min-h-[42vh] lg:min-h-full">
                {/* Zoomable Photo Container */}
                <div
                  className="relative w-full h-full transition-transform duration-500 ease-out"
                  style={{
                    transformOrigin: activePiece
                      ? activePiece.hotspot.focusOrigin
                      : '50% 50%',
                    transform: activePiece
                      ? `scale(${activePiece.hotspot.zoomScale})`
                      : 'scale(1)',
                  }}
                >
                  <img
                    src={activeLook.imageUrl}
                    alt={activeLook.title}
                    className="w-full h-full object-cover object-top"
                  />

                  {/* Garment Hotspot Pins */}
                  {activeLook.pieces.map((piece) => {
                    const isFocused = selectedPieceId === piece.id;
                    return (
                      <button
                        key={piece.id}
                        type="button"
                        onClick={() =>
                          setSelectedPieceId(isFocused ? null : piece.id)
                        }
                        style={{
                          left: `${piece.hotspot.x}%`,
                          top: `${piece.hotspot.y}%`,
                        }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 z-20 group flex items-center gap-1.5 focus:outline-none"
                        aria-label={`Inspect ${piece.name}`}
                      >
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center border shadow-md transition-transform ${
                            isFocused
                              ? 'bg-[#2B090C] text-[#FAF8F5] border-[#FAF8F5] scale-110'
                              : 'bg-[#FAF8F5]/95 text-[#2B090C] border-[#2B090C]/30 hover:scale-110'
                          }`}
                        >
                          <span className="w-2 h-2 rounded-full bg-current" />
                        </span>
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-medium tracking-[0.04em] whitespace-nowrap shadow-md transition-opacity ${
                            isFocused
                              ? 'bg-[#2B090C] text-[#FAF8F5] opacity-100'
                              : 'bg-[#2B090C]/80 text-[#FAF8F5] opacity-95 group-hover:bg-[#2B090C]'
                          }`}
                        >
                          {language === 'bn' ? piece.nameBn : piece.name}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Reset Zoom Button when Focused on a Garment */}
                {activePiece && (
                  <button
                    type="button"
                    onClick={() => setSelectedPieceId(null)}
                    className="absolute top-4 left-4 z-30 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FAF8F5]/95 text-[#2B090C] text-[11px] font-medium border border-[#E4DCD3] shadow-md hover:bg-[#2B090C] hover:text-[#FAF8F5] transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    {language === 'bn' ? 'পূর্ণ ছবি' : 'Full look'}
                  </button>
                )}

                {/* Switch between Looks right inside Modal */}
                <div className="absolute bottom-4 left-4 z-30 flex items-center gap-1.5 bg-[#FAF8F5]/90 backdrop-blur-sm p-1 border border-[#E4DCD3] shadow-sm">
                  <button
                    type="button"
                    onClick={() => stepLook(-1)}
                    className="p-1.5 text-[#2B090C] hover:bg-[#2B090C] hover:text-[#FAF8F5] transition-colors"
                    aria-label="Previous outfit"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-2 text-[11px] font-semibold tracking-[0.12em] uppercase text-[#2B090C] tabular-nums">
                    Look {activeIndex + 1} / {looks.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => stepLook(1)}
                    className="p-1.5 text-[#2B090C] hover:bg-[#2B090C] hover:text-[#FAF8F5] transition-colors"
                    aria-label="Next outfit"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* RIGHT: Deep Oxblood "In this look" Shoppable Breakdown */}
              <div className="lg:col-span-6 bg-[#23070A] text-[#FAF8F5] flex flex-col justify-between overflow-hidden">
                {/* Modal Header */}
                <div className="px-6 py-5 border-b border-[#3D1217] flex items-center justify-between shrink-0">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#FAF8F5]">
                        {language === 'bn' ? 'এই লুকে যা আছে' : 'In this look'}
                      </h2>
                      <span className="text-xs text-[#CBBAB2]">
                        {activeLook.pieces.length}{' '}
                        {language === 'bn' ? 'টি আইটেম' : 'items'}
                      </span>
                    </div>
                    <p className="text-xs text-[#CBBAB2] mt-0.5">
                      {language === 'bn' ? activeLook.titleBn : activeLook.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="p-2 text-[#CBBAB2] hover:text-[#FAF8F5] hover:bg-[#380E13] transition-colors"
                    aria-label="Close lookbook"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Scrollable Pieces List */}
                <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
                  {activeLook.pieces.map((piece) => {
                    const isExpanded = selectedPieceId === piece.id;
                    const chosenSize =
                      selectedSizes[piece.id] || piece.sizes[0] || 'M';
                    const isAdded = Boolean(addedIds[piece.id]);

                    return (
                      <div
                        key={piece.id}
                        className={`border transition-colors ${
                          isExpanded
                            ? 'border-[#E8D4C3]/60 bg-[#310C10]'
                            : 'border-[#3D1217] bg-[#2A090D] hover:border-[#5C232A]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedPieceId(isExpanded ? null : piece.id)
                          }
                          className="w-full p-4 flex items-center justify-between gap-4 text-left"
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <div className="w-14 h-16 bg-[#F3EDE6] overflow-hidden shrink-0">
                              <img
                                src={piece.imageUrl}
                                alt={piece.name}
                                style={{ objectPosition: piece.objectPosition }}
                                className="w-full h-full object-cover scale-125"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[10px] tracking-[0.2em] uppercase text-[#CBBAB2] mb-0.5">
                                {piece.categoryLabel}
                              </p>
                              <h3 className="font-sans text-sm sm:text-base font-medium text-[#FAF8F5] truncate">
                                {language === 'bn' ? piece.nameBn : piece.name}
                              </h3>
                              <p className="text-xs text-[#E3D5CC] mt-1 tabular-nums">
                                {formatBDT(piece.price)}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                              isAdded
                                ? 'bg-[#FAF8F5] text-[#2B090C] border-[#FAF8F5]'
                                : isExpanded
                                  ? 'border-[#FAF8F5] text-[#FAF8F5]'
                                  : 'border-[#5C232A] text-[#E3D5CC]'
                            }`}
                          >
                            {isAdded ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : isExpanded ? (
                              <Minus className="w-3.5 h-3.5" />
                            ) : (
                              <Plus className="w-3.5 h-3.5" />
                            )}
                          </span>
                        </button>

                        {isExpanded && (
                          <div className="px-4 pb-4 pt-1 border-t border-[#3D1217] space-y-3">
                            <div>
                              <p className="text-[11px] text-[#CBBAB2] mb-2">
                                {language === 'bn'
                                  ? 'সাইজ নির্বাচন করুন:'
                                  : 'Pick size:'}
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {piece.sizes.map((sz) => {
                                  const activeSz = chosenSize === sz;
                                  return (
                                    <button
                                      key={sz}
                                      type="button"
                                      onClick={() =>
                                        setSelectedSizes((prev) => ({
                                          ...prev,
                                          [piece.id]: sz,
                                        }))
                                      }
                                      className={`min-w-[36px] h-9 px-2.5 rounded-full text-xs font-medium border transition-colors ${
                                        activeSz
                                          ? 'bg-[#FAF8F5] text-[#2B090C] border-[#FAF8F5]'
                                          : 'border-[#5C232A] text-[#FAF8F5] hover:border-[#FAF8F5]'
                                      }`}
                                    >
                                      {sz}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleAddSinglePiece(piece)}
                              className="w-full py-3 bg-[#FAF8F5] text-[#2B090C] text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#EFE7DF] transition-colors flex items-center justify-center gap-2"
                            >
                              {isAdded ? (
                                <>
                                  <Check className="w-4 h-4" />
                                  {language === 'bn'
                                    ? 'ব্যাগে যোগ হয়েছে'
                                    : 'Added to bag'}
                                </>
                              ) : (
                                <>
                                  <ShoppingBag className="w-3.5 h-3.5" />
                                  {language === 'bn'
                                    ? 'ব্যাগে যোগ করুন'
                                    : 'Add to bag'}
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Sticky Bottom Complete-the-Look Bar */}
                <div className="px-6 py-5 border-t border-[#3D1217] bg-[#23070A] shrink-0 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#FAF8F5]">
                      {language === 'bn'
                        ? 'সম্পূর্ণ লুক একসাথে'
                        : 'Complete the look'}
                    </span>
                    <span className="text-[#CBBAB2]">
                      {activeLook.pieces.length}{' '}
                      {language === 'bn' ? 'টি পোশাক' : 'pieces'} ·{' '}
                      <strong className="text-[#FAF8F5] tabular-nums">
                        {formatBDT(fullLookTotal)}
                      </strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddFullLook}
                    className="w-full py-3.5 bg-[#FAF8F5] text-[#2B090C] text-xs tracking-[0.22em] uppercase font-semibold hover:bg-[#EFE7DF] transition-colors flex items-center justify-between px-5"
                  >
                    <span>
                      {language === 'bn'
                        ? 'সম্পূর্ণ লুক ব্যাগে যোগ করুন'
                        : 'Add full look'}
                    </span>
                    <span className="tabular-nums font-bold">
                      {formatBDT(fullLookTotal)}
                    </span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
