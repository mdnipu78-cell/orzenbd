import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Film,
  Play,
  User,
  X,
} from 'lucide-react';
import { AppView, BlogCategory, BlogPost, Language } from '../types/store';
import { IMG_ATELIER } from '../data/defaults';
import { SmartImage } from './SmartImage';

interface JournalViewProps {
  language: Language;
  posts: BlogPost[];
  onNavigate: (view: AppView, category?: string) => void;
}

const BLOG_CATEGORIES: ('All' | BlogCategory)[] = [
  'All',
  'Lookbook Film',
  'Campaign',
  'Style Guide',
  'Fabric & Craft',
];

const CATEGORY_LABELS_BN: Record<'All' | BlogCategory, string> = {
  All: 'সবগুলো',
  'Lookbook Film': 'লুকবুক ভিডিও',
  Campaign: 'ক্যাম্পেইন',
  'Style Guide': 'স্টাইল গাইড',
  'Fabric & Craft': 'কাপড় ও কারুশিল্প',
};

export function parseVideoSource(url?: string):
  | { type: 'youtube'; embedUrl: string }
  | { type: 'vimeo'; embedUrl: string }
  | { type: 'mp4'; src: string }
  | null {
  const raw = (url || '').trim();
  if (!raw) return null;

  const ytMatch = raw.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
  );
  if (ytMatch?.[1]) {
    return {
      type: 'youtube',
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0`,
    };
  }

  const vimeoMatch = raw.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch?.[1]) {
    return {
      type: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
    };
  }

  return { type: 'mp4', src: raw };
}

function formatPostDate(iso?: string, lang: Language = 'en'): string {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export const JournalView: React.FC<JournalViewProps> = ({
  language,
  posts,
  onNavigate,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | BlogCategory>('All');
  const [filmsOnly, setFilmsOnly] = useState(false);
  const [activePost, setActivePost] = useState<BlogPost | null>(null);

  const publishedPosts = useMemo(
    () =>
      posts
        .filter((p) => p.status === 'published')
        .sort((a, b) =>
          (b.publishedAt || b.createdAt || '').localeCompare(a.publishedAt || a.createdAt || '')
        ),
    [posts]
  );

  const filteredPosts = useMemo(() => {
    return publishedPosts.filter((p) => {
      const catMatch = selectedCategory === 'All' || p.category === selectedCategory;
      const videoMatch = !filmsOnly || Boolean(p.videoUrl && p.videoUrl.trim());
      return catMatch && videoMatch;
    });
  }, [publishedPosts, selectedCategory, filmsOnly]);

  const featuredPost =
    filteredPosts.find((p) => p.featured) || filteredPosts[0] || null;
  const remainingPosts = featuredPost
    ? filteredPosts.filter((p) => p.id !== featuredPost.id)
    : [];

  const renderVideoPlayer = (post: BlogPost, autoPlay = false) => {
    const parsed = parseVideoSource(post.videoUrl);
    if (!parsed) {
      return (
        <SmartImage
          src={post.coverImageUrl || IMG_ATELIER}
          alt={post.title}
          className="w-full h-full object-cover"
        />
      );
    }
    if (parsed.type === 'youtube' || parsed.type === 'vimeo') {
      return (
        <iframe
          src={parsed.embedUrl}
          title={post.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="w-full h-full border-0"
        />
      );
    }
    return (
      <video
        src={parsed.src}
        poster={post.coverImageUrl || IMG_ATELIER}
        controls
        playsInline
        autoPlay={autoPlay}
        preload="metadata"
        className="w-full h-full object-cover bg-[#33080E]"
      />
    );
  };

  return (
    <div className="bg-[#F5EFE8] text-[#33080E] min-h-[75vh]">
      {/* Masthead */}
      <section className="border-b border-[#D8C9BA] bg-[#EAE0D4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <p className="text-[11px] tracking-[0.26em] uppercase text-[#4A0D15] font-semibold mb-3">
            ORZEN JOURNAL &amp; LOOKBOOK FILMS
          </p>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-medium leading-[1.08] max-w-3xl text-[#33080E]">
              {language === 'bn'
                ? 'ফ্যাশন ফিল্ম, স্টাইল গাইড ও অ্যাটেলিয়ারের গল্প'
                : 'Lookbook Films, Fabric Craft & Tailoring Notes'}
            </h1>
            <p className="text-sm text-[#5D413E] max-w-md leading-relaxed">
              {language === 'bn'
                ? 'নতুন কালেকশনের ভিডিও শোকেস, কাপড়ের মান বিশ্লেষণ এবং আধুনিক মেন্সওয়্যার স্টাইলিং গাইড।'
                : 'Watch seasonal campaign reels, examine fabric architecture, and explore tailored dressing perspectives from Dhaka.'}
            </p>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="border-b border-[#D8C9BA] bg-[#F5EFE8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {BLOG_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 text-xs tracking-[0.16em] uppercase transition-colors border ${
                    active
                      ? 'bg-[#4A0D15] text-[#FAF5EE] border-[#4A0D15] font-semibold'
                      : 'bg-[#FAF5EE] text-[#5D413E] border-[#D8C9BA] hover:border-[#4A0D15]'
                  }`}
                >
                  {language === 'bn' ? CATEGORY_LABELS_BN[cat] : cat}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setFilmsOnly((v) => !v)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs tracking-[0.16em] uppercase border transition-colors ${
              filmsOnly
                ? 'bg-[#4A0D15] text-[#FAF5EE] border-[#4A0D15] font-semibold'
                : 'bg-[#FAF5EE] text-[#4A0D15] border-[#D8C9BA] hover:border-[#4A0D15]'
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            {language === 'bn' ? 'শুধু ভিডিও পোস্ট' : 'Video Stories Only'}
          </button>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-14">
        {filteredPosts.length === 0 ? (
          <div className="border border-[#D8C9BA] bg-[#EAE0D4] p-12 text-center space-y-3">
            <Film className="w-7 h-7 mx-auto text-[#4A0D15]" />
            <h2 className="font-editorial text-2xl font-medium text-[#33080E]">
              {language === 'bn'
                ? 'এই বিভাগে কোনো পোস্ট পাওয়া যায়নি'
                : 'No stories found in this filter'}
            </h2>
            <p className="text-sm text-[#5D413E]">
              {language === 'bn'
                ? 'সব পোস্ট দেখতে ফিল্টার পরিবর্তন করুন।'
                : 'Reset filters to view all published articles and lookbook videos.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setFilmsOnly(false);
              }}
              className="mt-2 px-5 py-2.5 bg-[#4A0D15] text-[#FAF5EE] text-xs tracking-[0.18em] uppercase font-semibold hover:bg-[#60141E] transition-colors"
            >
              {language === 'bn' ? 'সব পোস্ট দেখুন' : 'Show All Stories'}
            </button>
          </div>
        ) : (
          <>
            {/* Featured Lead Story / Video */}
            {featuredPost && (
              <article className="grid grid-cols-1 lg:grid-cols-12 border border-[#D8C9BA] bg-[#FAF5EE]">
                <div className="lg:col-span-7 aspect-video lg:aspect-[16/10] bg-[#33080E] relative overflow-hidden">
                  {renderVideoPlayer(featuredPost)}
                  {featuredPost.videoUrl && (
                    <span className="pointer-events-none absolute top-4 left-4 inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#4A0D15]/90 text-[#FAF5EE] text-[10px] tracking-[0.18em] uppercase border border-[#FAF5EE]/25">
                      <Film className="w-3 h-3" />
                      {language === 'bn' ? 'ভিডিও ফিচার' : 'Video Feature'}
                    </span>
                  )}
                </div>

                <div className="lg:col-span-5 p-7 sm:p-10 flex flex-col justify-between gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 text-[11px] tracking-[0.2em] uppercase text-[#4A0D15] font-semibold">
                      <span>
                        {language === 'bn'
                          ? CATEGORY_LABELS_BN[featuredPost.category]
                          : featuredPost.category}
                      </span>
                      <span>·</span>
                      <span className="text-[#7D6360]">
                        {formatPostDate(
                          featuredPost.publishedAt || featuredPost.createdAt,
                          language
                        )}
                      </span>
                    </div>

                    <h2 className="font-editorial text-2xl sm:text-3xl font-medium leading-snug text-[#33080E]">
                      {language === 'bn' && featuredPost.titleBn
                        ? featuredPost.titleBn
                        : featuredPost.title}
                    </h2>

                    <p className="text-sm text-[#5D413E] leading-relaxed">
                      {language === 'bn' && featuredPost.excerptBn
                        ? featuredPost.excerptBn
                        : featuredPost.excerpt}
                    </p>
                  </div>

                  <div className="pt-5 border-t border-[#D8C9BA] flex items-center justify-between gap-4">
                    <span className="text-xs text-[#7D6360] inline-flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5" />
                      {featuredPost.authorName}
                    </span>

                    <button
                      type="button"
                      onClick={() => setActivePost(featuredPost)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#4A0D15] text-[#FAF5EE] text-xs tracking-[0.18em] uppercase font-semibold hover:bg-[#60141E] transition-colors"
                    >
                      {featuredPost.videoUrl ? (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          {language === 'bn' ? 'পুরো ভিডিও ও গল্প' : 'Watch & Read'}
                        </>
                      ) : (
                        <>
                          {language === 'bn' ? 'বিস্তারিত পড়ুন' : 'Read Story'}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            )}

            {/* Editorial Grid */}
            {remainingPosts.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                {remainingPosts.map((post) => {
                  const hasVideo = Boolean(post.videoUrl && post.videoUrl.trim());
                  return (
                    <article
                      key={post.id}
                      className="group border border-[#D8C9BA] bg-[#FAF5EE] flex flex-col justify-between hover:border-[#4A0D15] transition-colors"
                    >
                      <div>
                        <button
                          type="button"
                          onClick={() => setActivePost(post)}
                          className="relative w-full aspect-[16/10] bg-[#33080E] overflow-hidden block text-left"
                        >
                          <SmartImage
                            src={post.coverImageUrl || IMG_ATELIER}
                            alt={post.title}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                          />
                          {hasVideo && (
                            <div className="absolute inset-0 bg-[#33080E]/35 flex items-center justify-center">
                              <span className="w-12 h-12 rounded-full bg-[#FAF5EE]/95 text-[#4A0D15] flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                                <Play className="w-5 h-5 ml-0.5" />
                              </span>
                            </div>
                          )}
                          <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#FAF5EE]/95 text-[#4A0D15] text-[10px] tracking-[0.18em] uppercase font-semibold">
                            {language === 'bn'
                              ? CATEGORY_LABELS_BN[post.category]
                              : post.category}
                          </span>
                        </button>

                        <div className="p-6 space-y-3">
                          <div className="flex items-center gap-2 text-[11px] text-[#7D6360]">
                            <Calendar className="w-3 h-3" />
                            <span>
                              {formatPostDate(post.publishedAt || post.createdAt, language)}
                            </span>
                            {hasVideo && (
                              <>
                                <span>·</span>
                                <span className="uppercase tracking-[0.14em] text-[#4A0D15] font-semibold">
                                  Video
                                </span>
                              </>
                            )}
                          </div>

                          <h3 className="font-editorial text-xl font-medium leading-snug text-[#33080E]">
                            <button
                              type="button"
                              onClick={() => setActivePost(post)}
                              className="text-left hover:text-[#4A0D15] hover:underline underline-offset-4"
                            >
                              {language === 'bn' && post.titleBn ? post.titleBn : post.title}
                            </button>
                          </h3>

                          <p className="text-sm text-[#5D413E] leading-relaxed line-clamp-3">
                            {language === 'bn' && post.excerptBn ? post.excerptBn : post.excerpt}
                          </p>
                        </div>
                      </div>

                      <div className="px-6 pb-6 pt-3 border-t border-[#EAE0D4] flex items-center justify-between">
                        <span className="text-xs text-[#7D6360]">{post.authorName}</span>
                        <button
                          type="button"
                          onClick={() => setActivePost(post)}
                          className="inline-flex items-center gap-1.5 text-xs tracking-[0.16em] uppercase font-semibold text-[#4A0D15] hover:underline underline-offset-4"
                        >
                          {hasVideo
                            ? language === 'bn'
                              ? 'ভিডিও দেখুন'
                              : 'Watch'
                            : language === 'bn'
                            ? 'পড়ুন'
                            : 'Read'}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Article & Video Reader Modal */}
      {activePost && (
        <div
          className="fixed inset-0 z-50 bg-[#33080E]/80 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={() => setActivePost(null)}
        >
          <div
            className="bg-[#F5EFE8] text-[#33080E] w-full max-w-4xl max-h-[92vh] overflow-y-auto border border-[#D8C9BA] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-[#F4EDE4]/95 border-b border-[#D8C9BA] px-5 sm:px-8 py-4 flex items-center justify-between gap-4">
              <div className="text-[11px] tracking-[0.2em] uppercase text-[#4A0D15] font-semibold">
                {language === 'bn'
                  ? CATEGORY_LABELS_BN[activePost.category]
                  : activePost.category}{' '}
                · {formatPostDate(activePost.publishedAt || activePost.createdAt, language)}
              </div>
              <button
                type="button"
                onClick={() => setActivePost(null)}
                className="p-1.5 hover:bg-[#EAE0D4] text-[#4A0D15]"
                aria-label="Close article"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="aspect-video bg-[#33080E] w-full overflow-hidden">
              {renderVideoPlayer(activePost, true)}
            </div>

            <div className="p-6 sm:p-10 space-y-6">
              <div className="space-y-3">
                <h2 className="font-editorial text-3xl sm:text-4xl font-medium leading-tight text-[#33080E]">
                  {language === 'bn' && activePost.titleBn
                    ? activePost.titleBn
                    : activePost.title}
                </h2>
                <p className="text-xs tracking-[0.14em] uppercase text-[#7D6360]">
                  {language === 'bn' ? 'লেখক:' : 'By'} {activePost.authorName}
                </p>
              </div>

              <div className="space-y-4 text-sm sm:text-base text-[#5D413E] leading-relaxed whitespace-pre-line border-t border-[#D8C9BA] pt-6">
                {language === 'bn' && activePost.contentBn
                  ? activePost.contentBn
                  : activePost.content}
              </div>

              <div className="pt-6 border-t border-[#D8C9BA] flex flex-wrap items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setActivePost(null);
                    onNavigate('shop');
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#4A0D15] text-[#FAF5EE] text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#60141E] transition-colors"
                >
                  {language === 'bn' ? 'কালেকশন শপিং করুন' : 'Shop the Collection'}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActivePost(null)}
                  className="px-5 py-3 border border-[#D8C9BA] bg-[#FAF5EE] text-[#33080E] text-xs tracking-[0.18em] uppercase hover:border-[#4A0D15] transition-colors"
                >
                  {language === 'bn' ? 'বন্ধ করুন' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
