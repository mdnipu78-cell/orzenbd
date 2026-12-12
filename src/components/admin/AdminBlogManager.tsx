import React, { useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  Film,
  Image as ImageIcon,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, uploadMediaFile } from '../../lib/firebase';
import { STARTER_BLOG_SEED } from '../../data/defaults';
import {
  BlogCategory,
  BlogPost,
  BlogPostStatus,
  Language,
} from '../../types/store';
import { parseVideoSource } from '../JournalView';
import { SmartImage } from '../SmartImage';

interface AdminBlogManagerProps {
  language: Language;
  blogPosts: BlogPost[];
  hasFirestorePosts: boolean;
  onRefresh: () => Promise<void>;
}

const BLOG_CATEGORIES: BlogCategory[] = [
  'Lookbook Film',
  'Campaign',
  'Style Guide',
  'Fabric & Craft',
];

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 140) || `orzen-story-${Date.now()}`
  );
}

export const AdminBlogManager: React.FC<AdminBlogManagerProps> = ({
  language,
  blogPosts,
  hasFirestorePosts,
  onRefresh,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [category, setCategory] = useState<BlogCategory>('Lookbook Film');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [excerptBn, setExcerptBn] = useState('');
  const [content, setContent] = useState('');
  const [contentBn, setContentBn] = useState('');
  const [authorName, setAuthorName] = useState('ORZEN Editorial Studio');
  const [status, setStatus] = useState<BlogPostStatus>('published');
  const [featured, setFeatured] = useState(false);

  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setTitleBn('');
    setCategory('Lookbook Film');
    setCoverImageUrl('');
    setVideoUrl('');
    setExcerpt('');
    setExcerptBn('');
    setContent('');
    setContentBn('');
    setAuthorName('ORZEN Editorial Studio');
    setStatus('published');
    setFeatured(false);
  };

  const handleEdit = (post: BlogPost) => {
    setEditingId(post.id);
    setTitle(post.title);
    setTitleBn(post.titleBn || '');
    setCategory(post.category);
    setCoverImageUrl(post.coverImageUrl || '');
    setVideoUrl(post.videoUrl || '');
    setExcerpt(post.excerpt);
    setExcerptBn(post.excerptBn || '');
    setContent(post.content);
    setContentBn(post.contentBn || '');
    setAuthorName(post.authorName || 'ORZEN Editorial Studio');
    setStatus(post.status);
    setFeatured(Boolean(post.featured));
    setNotice(null);
    setErrorMsg(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg(
        language === 'bn'
          ? 'কভার ছবি সর্বোচ্চ ৫ এমবি হতে পারবে।'
          : 'Cover image must be 5MB or smaller.'
      );
      return;
    }
    setUploadingCover(true);
    try {
      const url = await uploadMediaFile(file, 'blog');
      setCoverImageUrl(url);
      setNotice(
        language === 'bn'
          ? 'কভার ছবি আপলোড হয়েছে। নিচে Publish / Save বাটনে চাপ দিন।'
          : 'Cover image uploaded. Click Save Post to publish.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Cover upload failed.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    if (file.size > 25 * 1024 * 1024) {
      setErrorMsg(
        language === 'bn'
          ? 'সরাসরি ভিডিও ফাইল সর্বোচ্চ ২৫ এমবি হতে পারবে। বড় ভিডিও হলে YouTube লিংক দিন।'
          : 'Direct video upload limit is 25MB (.mp4 or .webm). For longer films, paste a YouTube or Vimeo link.'
      );
      return;
    }
    setUploadingVideo(true);
    try {
      const url = await uploadMediaFile(file, 'blog');
      setVideoUrl(url);
      setNotice(
        language === 'bn'
          ? 'ভিডিও আপলোড সম্পন্ন হয়েছে! এখন Save Post বাটনে চাপ দিন।'
          : 'Video uploaded successfully. Click Save Post to publish.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Video upload failed.');
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setErrorMsg(null);

    const cleanTitle = title.trim();
    const cleanExcerpt = excerpt.trim();
    const cleanContent = content.trim();

    if (!cleanTitle || !cleanExcerpt || !cleanContent) {
      setErrorMsg(
        language === 'bn'
          ? 'শিরোনাম, সংক্ষিপ্ত বিবরণ এবং মূল লেখা পূরণ করুন।'
          : 'Title, short excerpt, and story content are required.'
      );
      return;
    }

    setSaving(true);
    try {
      const now = new Date().toISOString();
      const existing = editingId ? blogPosts.find((p) => p.id === editingId) : undefined;
      const payload: Omit<BlogPost, 'id'> = {
        title: cleanTitle.slice(0, 200),
        titleBn: titleBn.trim() || undefined,
        slug: slugify(cleanTitle),
        excerpt: cleanExcerpt.slice(0, 600),
        excerptBn: excerptBn.trim() || undefined,
        content: cleanContent.slice(0, 20000),
        contentBn: contentBn.trim() || undefined,
        category,
        coverImageUrl: coverImageUrl.trim() || undefined,
        videoUrl: videoUrl.trim() || undefined,
        status,
        featured,
        authorName: (authorName.trim() || auth.currentUser?.displayName || 'ORZEN Editorial').slice(
          0,
          120
        ),
        publishedAt:
          status === 'published'
            ? existing?.publishedAt || now
            : existing?.publishedAt || undefined,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };

      // Clean undefined keys for Firestore
      const cleanPayload = Object.fromEntries(
        Object.entries(payload).filter(([, v]) => v !== undefined)
      );

      if (editingId && !editingId.startsWith('starter-blog-')) {
        await setDoc(doc(db, 'blogPosts', editingId), cleanPayload, { merge: true });
      } else {
        await addDoc(collection(db, 'blogPosts'), cleanPayload);
      }

      resetForm();
      setNotice(
        language === 'bn'
          ? 'ব্লগ ও ভিডিও পোস্ট সফলভাবে সংরক্ষিত হয়েছে!'
          : 'Journal post saved to Firestore!'
      );
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save post.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (post: BlogPost) => {
    if (post.id.startsWith('starter-blog-')) return;
    const nextStatus: BlogPostStatus = post.status === 'published' ? 'draft' : 'published';
    await setDoc(
      doc(db, 'blogPosts', post.id),
      {
        status: nextStatus,
        publishedAt: nextStatus === 'published' ? post.publishedAt || new Date().toISOString() : post.publishedAt || '',
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    await onRefresh();
  };

  const handleDelete = async (post: BlogPost) => {
    if (post.id.startsWith('starter-blog-')) return;
    await deleteDoc(doc(db, 'blogPosts', post.id));
    if (editingId === post.id) resetForm();
    await onRefresh();
  };

  const handleSeedStarterBlogs = async () => {
    setSeeding(true);
    setErrorMsg(null);
    try {
      const batch = writeBatch(db);
      STARTER_BLOG_SEED.forEach((post) => {
        batch.set(doc(collection(db, 'blogPosts')), post);
      });
      await batch.commit();
      setNotice(
        language === 'bn'
          ? '৩টি স্টার্টার ব্লগ পোস্ট ডাটাবেসে যোগ করা হয়েছে।'
          : '3 starter editorial posts published to Firestore.'
      );
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not seed starter posts.');
    } finally {
      setSeeding(false);
    }
  };

  const parsedPreviewVideo = parseVideoSource(videoUrl);

  return (
    <div className="space-y-6">
      {!hasFirestorePosts && (
        <div className="border border-[#28090D]/20 bg-[#28090D] text-white rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] tracking-[0.2em] uppercase text-[#E2C8BC]">
              Journal Setup
            </p>
            <h2 className="font-editorial text-xl font-medium">
              {language === 'bn'
                ? 'এখনো কোনো লাইভ ব্লগ সেভ করা নেই'
                : 'Initialize ORZEN Journal & Video Blog'}
            </h2>
            <p className="text-xs text-[#DFD3CB]">
              {language === 'bn'
                ? 'নিচের বাটনে চাপ দিয়ে ৩টি স্টার্টার আর্টিকেল যোগ করুন অথবা সরাসরি নতুন ভিডিও পোস্ট তৈরি করুন।'
                : 'Seed the 3 starter editorial posts into Firestore or create your first video story below.'}
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedStarterBlogs}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FAF8F5] text-[#28090D] text-xs font-semibold tracking-[0.14em] uppercase shrink-0 hover:bg-[#EFE9E2]"
          >
            <Sparkles className="w-4 h-4" />
            {seeding ? 'Adding...' : language === 'bn' ? 'স্টার্টার পোস্ট যোগ করুন' : 'Seed Starter Posts'}
          </button>
        </div>
      )}

      {/* Create / Edit Post Form */}
      <form
        onSubmit={handleSavePost}
        className="border border-[#E4DCD4] bg-[#FFFDF9] rounded-3xl p-5 sm:p-7 space-y-5 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4DCD4] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#28090D] text-white flex items-center justify-center">
              <Film className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-editorial text-xl font-medium text-[#28090D]">
                {editingId
                  ? language === 'bn'
                    ? 'ব্লগ পোস্ট এডিট করুন'
                    : 'Edit Journal / Video Post'
                  : language === 'bn'
                  ? 'নতুন ভিডিও বা ব্লগ পোস্ট আপলোড করুন'
                  : 'Create New Video / Journal Post'}
              </h3>
              <p className="text-xs text-[#6E5B59]">
                {language === 'bn'
                  ? 'সরাসরি .mp4/.webm ভিডিও আপলোড করুন অথবা YouTube লিংক ও কভার ছবি দিন'
                  : 'Upload .mp4 / .webm video reels (max 25MB) or paste a YouTube / Vimeo link'}
              </p>
            </div>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3.5 py-1.5 rounded-xl border border-[#E4DCD4] text-xs text-[#554341] hover:border-[#28090D]"
            >
              {language === 'bn' ? 'নতুন পোস্ট লিখুন' : 'Cancel Edit'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">
              Title (English) *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Dhaka Autumn Suiting Lookbook Film"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E4DCD4] text-sm focus:outline-none focus:border-[#28090D]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">
              Title (বাংলা — Optional)
            </label>
            <input
              type="text"
              placeholder="যেমন: নতুন অটাম লুকবুক ভিডিও"
              value={titleBn}
              onChange={(e) => setTitleBn(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E4DCD4] text-sm focus:outline-none focus:border-[#28090D]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">
              Category *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as BlogCategory)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4DCD4] bg-[#FFFDF9] text-sm focus:outline-none focus:border-[#28090D]"
            >
              {BLOG_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">
              Author / Studio Name
            </label>
            <input
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E4DCD4] text-sm focus:outline-none focus:border-[#28090D]"
            />
          </div>
        </div>

        {/* Media Upload Row: Video + Cover Image */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 bg-[#EFE9E2]/70 border border-[#E4DCD4] rounded-2xl p-4">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#28090D]">
              {language === 'bn'
                ? 'ভিডিও আপলোড (.mp4 / .webm, সর্বোচ্চ 25MB) অথবা YouTube লিংক'
                : 'Video Upload (.mp4 / .webm up to 25MB) or YouTube/Vimeo Link'}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="https://... (.mp4 or YouTube link)"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FFFDF9] border border-[#E4DCD4] text-xs focus:outline-none focus:border-[#28090D]"
              />
              <label className="px-3.5 py-2 rounded-xl bg-[#28090D] text-white text-xs font-medium cursor-pointer inline-flex items-center gap-1.5 shrink-0 hover:bg-[#3D1117]">
                <Upload className="w-3.5 h-3.5" />
                {uploadingVideo
                  ? '...'
                  : language === 'bn'
                  ? 'ভিডিও দিন'
                  : 'Upload Video'}
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  onChange={handleVideoUpload}
                  className="sr-only"
                />
              </label>
            </div>
            {parsedPreviewVideo && (
              <div className="aspect-video rounded-xl overflow-hidden bg-[#1E0609] border border-[#E4DCD4]">
                {parsedPreviewVideo.type === 'mp4' ? (
                  <video
                    src={parsedPreviewVideo.src}
                    controls
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <iframe
                    src={parsedPreviewVideo.embedUrl}
                    title="Video Preview"
                    className="w-full h-full border-0"
                    allowFullScreen
                  />
                )}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#28090D]">
              {language === 'bn'
                ? 'কভার / থাম্বনেইল ছবি (সর্বোচ্চ 5MB)'
                : 'Cover / Thumbnail Image (Optional, up to 5MB)'}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="https://... or upload cover photo"
                value={coverImageUrl}
                onChange={(e) => setCoverImageUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FFFDF9] border border-[#E4DCD4] text-xs focus:outline-none focus:border-[#28090D]"
              />
              <label className="px-3.5 py-2 rounded-xl border border-[#28090D] bg-[#FFFDF9] text-[#28090D] text-xs font-medium cursor-pointer inline-flex items-center gap-1.5 shrink-0 hover:bg-[#EFE9E2]">
                <ImageIcon className="w-3.5 h-3.5" />
                {uploadingCover
                  ? '...'
                  : language === 'bn'
                  ? 'ছবি দিন'
                  : 'Upload Photo'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCoverUpload}
                  className="sr-only"
                />
              </label>
            </div>
            {coverImageUrl && (
              <div className="aspect-video rounded-xl overflow-hidden bg-[#FFFDF9] border border-[#E4DCD4]">
                <SmartImage
                  src={coverImageUrl}
                  alt="Cover preview"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">
              Short Summary / Excerpt (EN) *
            </label>
            <textarea
              rows={2}
              required
              placeholder="Brief 1-2 sentence summary shown on blog cards..."
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E4DCD4] text-sm focus:outline-none focus:border-[#28090D]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">
              Short Summary (বাংলা — Optional)
            </label>
            <textarea
              rows={2}
              placeholder="কার্ডে দেখানোর জন্য সংক্ষিপ্ত বিবরণ..."
              value={excerptBn}
              onChange={(e) => setExcerptBn(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E4DCD4] text-sm focus:outline-none focus:border-[#28090D]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">
              Full Article Story (EN) *
            </label>
            <textarea
              rows={4}
              required
              placeholder="Full article narrative, styling tips, or lookbook breakdown..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E4DCD4] text-sm focus:outline-none focus:border-[#28090D]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">
              Full Article Story (বাংলা — Optional)
            </label>
            <textarea
              rows={4}
              placeholder="বিস্তারিত লেখা বাংলায়..."
              value={contentBn}
              onChange={(e) => setContentBn(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E4DCD4] text-sm focus:outline-none focus:border-[#28090D]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex flex-wrap items-center gap-4">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as BlogPostStatus)}
              className="px-3.5 py-2 rounded-xl border border-[#E4DCD4] bg-[#FFFDF9] text-xs font-medium text-[#28090D]"
            >
              <option value="published">Published (Live on Website)</option>
              <option value="draft">Draft (Hidden)</option>
            </select>

            <label className="inline-flex items-center gap-2 text-xs text-[#28090D] cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
              />
              Pin as Featured Top Story
            </label>
          </div>

          <button
            type="submit"
            disabled={saving || uploadingCover || uploadingVideo}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#28090D] text-white text-xs tracking-[0.16em] uppercase font-semibold hover:bg-[#3D1117] disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {saving
              ? 'Saving...'
              : editingId
              ? language === 'bn'
                ? 'আপডেট সেভ করুন'
                : 'Update Post'
              : language === 'bn'
              ? 'পোস্ট পাবলিশ করুন'
              : 'Publish Post'}
          </button>
        </div>

        {notice && (
          <div className="flex items-center gap-2 text-xs text-[#28090D] bg-[#EFE9E2] border border-[#E4DCD4] rounded-xl px-4 py-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {notice}
          </div>
        )}
        {errorMsg && (
          <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
            {errorMsg}
          </div>
        )}
      </form>

      {/* Posts List */}
      <div className="border border-[#E4DCD4] bg-[#FFFDF9] rounded-3xl overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-[#E4DCD4] bg-[#EFE9E2]/70 flex items-center justify-between">
          <h3 className="text-xs tracking-[0.18em] uppercase font-semibold text-[#28090D]">
            {language === 'bn'
              ? `প্রকাশিত ও ড্রাফট পোস্ট (${blogPosts.length})`
              : `Journal & Video Library (${blogPosts.length})`}
          </h3>
        </div>

        <div className="divide-y divide-[#E4DCD4]">
          {blogPosts.map((post) => {
            const isStarterPreview = post.id.startsWith('starter-blog-');
            const hasVideo = Boolean(post.videoUrl && post.videoUrl.trim());
            return (
              <div
                key={post.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-24 h-16 rounded-xl bg-[#28090D] overflow-hidden shrink-0 border border-[#E4DCD4] relative">
                    {post.coverImageUrl ? (
                      <SmartImage
                        src={post.coverImageUrl}
                        alt={post.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white/75">
                        <Film className="w-5 h-5" />
                      </div>
                    )}
                    {hasVideo && (
                      <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-[#28090D]/85 text-white text-[9px] uppercase">
                        Video
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[10px] tracking-[0.14em] uppercase">
                      <span className="px-2 py-0.5 rounded-full bg-[#EFE9E2] text-[#28090D] font-medium">
                        {post.category}
                      </span>
                      {post.featured && (
                        <span className="px-2 py-0.5 rounded-full bg-[#28090D] text-white">
                          Featured
                        </span>
                      )}
                      {isStarterPreview && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                          Preview Only
                        </span>
                      )}
                    </div>
                    <p className="font-medium text-sm text-[#28090D] truncate">
                      {language === 'bn' && post.titleBn ? post.titleBn : post.title}
                    </p>
                    <p className="text-xs text-[#6E5B59] line-clamp-1">{post.excerpt}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!isStarterPreview && (
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(post)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border ${
                        post.status === 'published'
                          ? 'bg-[#28090D] text-white border-[#28090D]'
                          : 'bg-[#FFFDF9] text-[#6E5B59] border-[#E4DCD4]'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {post.status === 'published' ? 'Published' : 'Draft'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleEdit(post)}
                    className="p-2 rounded-xl border border-[#E4DCD4] text-[#28090D] hover:bg-[#EFE9E2]"
                    aria-label="Edit post"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>

                  {!isStarterPreview && (
                    <button
                      type="button"
                      onClick={() => handleDelete(post)}
                      className="p-2 rounded-xl border border-[#E4DCD4] text-red-600 hover:bg-red-50"
                      aria-label="Delete post"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
