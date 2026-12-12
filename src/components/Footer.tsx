import React, { useState } from 'react';
import { Facebook, Instagram, MessageCircle, Youtube } from 'lucide-react';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { AppView, Language, WebsiteSettings } from '../types/store';
import { t } from '../lib/i18n';
import { OrzenLogo } from './OrzenLogo';

function normalizeSocialUrl(
  raw?: string,
  platform?: 'facebook' | 'instagram' | 'tiktok' | 'youtube'
): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return null;
  if (trimmed.startsWith('@')) {
    const handle = trimmed.slice(1);
    if (!handle) return null;
    if (platform === 'facebook') return `https://facebook.com/${handle}`;
    if (platform === 'instagram') return `https://instagram.com/${handle}`;
    if (platform === 'tiktok') return `https://www.tiktok.com/@${handle}`;
    if (platform === 'youtube') return `https://www.youtube.com/@${handle}`;
  }
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

interface FooterProps {
  language: Language;
  websiteSettings: WebsiteSettings;
  isAdmin?: boolean;
  onNavigate: (view: AppView, category?: string) => void;
  onOpenAdminLogin: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  language,
  websiteSettings,
  isAdmin = false,
  onNavigate,
  onOpenAdminLogin,
}) => {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setStatusMessage(
        language === 'bn' ? 'সঠিক ইমেইল দিন।' : 'Please enter a valid email address.'
      );
      return;
    }
    setSubmitting(true);
    setStatusMessage(null);
    try {
      await addDoc(collection(db, 'newsletter'), {
        email: cleaned,
        language,
        createdAt: new Date().toISOString(),
      });
      setEmail('');
      setStatusMessage(
        language === 'bn'
          ? 'ORZEN নিউজলেটারে যুক্ত হওয়ার জন্য ধন্যবাদ।'
          : 'Welcome to The ORZEN Dispatch.'
      );
    } catch {
      setStatusMessage(
        language === 'bn' ? 'সাবস্ক্রাইব করা যায়নি।' : 'Unable to subscribe right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#33080E] text-[#FAF5EE] border-t border-[#591821]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-4 space-y-5">
            <OrzenLogo
              variant="light"
              size="md"
              logoUrl={websiteSettings.logoUrl}
            />
            <p className="text-sm text-[#E6D8CE] leading-relaxed max-w-sm">
              {language === 'bn'
                ? 'আধুনিক পুরুষদের জন্য সময়াতীত অক্সব্লাড ও স্টোন টেইলারিং, প্রিমিয়াম পাঞ্জাবি এবং অভিজাত অ্যাক্সেসরিজ।'
                : 'Contemporary menswear defined by architectural tailoring in deep oxblood and warm stone, breathable fine fabrics, and quiet confidence.'}
            </p>
            <div className="text-xs text-[#E6D8CE] space-y-1">
              {websiteSettings.storeAddress?.trim() && (
                <p>{websiteSettings.storeAddress}</p>
              )}
              <p>
                {websiteSettings.supportEmail} · {websiteSettings.supportPhone}
              </p>
            </div>

            {(() => {
              const waDigits = websiteSettings.whatsappNumber.replace(/\D/g, '');
              const fbUrl = normalizeSocialUrl(websiteSettings.socialLinks?.facebook, 'facebook');
              const igUrl = normalizeSocialUrl(websiteSettings.socialLinks?.instagram, 'instagram');
              const ttUrl = normalizeSocialUrl(websiteSettings.socialLinks?.tiktok, 'tiktok');
              const ytUrl = normalizeSocialUrl(websiteSettings.socialLinks?.youtube, 'youtube');
              const hasAnySocial = Boolean(waDigits || fbUrl || igUrl || ttUrl || ytUrl);
              if (!hasAnySocial) return null;
              return (
                <div className="pt-1 flex flex-wrap items-center gap-2.5">
                  {waDigits && (
                    <a
                      href={`https://wa.me/${waDigits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="WhatsApp"
                      title="WhatsApp"
                      className="w-9 h-9 rounded-full border border-[#641D27] text-[#FAF5EE] hover:bg-[#FAF5EE] hover:text-[#4A0D15] hover:border-[#FAF5EE] transition-colors inline-flex items-center justify-center"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                  )}
                  {fbUrl && (
                    <a
                      href={fbUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Facebook"
                      title="Facebook"
                      className="w-9 h-9 rounded-full border border-[#641D27] text-[#FAF5EE] hover:bg-[#FAF5EE] hover:text-[#4A0D15] hover:border-[#FAF5EE] transition-colors inline-flex items-center justify-center"
                    >
                      <Facebook className="w-4 h-4" />
                    </a>
                  )}
                  {igUrl && (
                    <a
                      href={igUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Instagram"
                      title="Instagram"
                      className="w-9 h-9 rounded-full border border-[#641D27] text-[#FAF5EE] hover:bg-[#FAF5EE] hover:text-[#4A0D15] hover:border-[#FAF5EE] transition-colors inline-flex items-center justify-center"
                    >
                      <Instagram className="w-4 h-4" />
                    </a>
                  )}
                  {ttUrl && (
                    <a
                      href={ttUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="TikTok"
                      title="TikTok"
                      className="w-9 h-9 rounded-full border border-[#641D27] text-[#FAF5EE] hover:bg-[#FAF5EE] hover:text-[#4A0D15] hover:border-[#FAF5EE] transition-colors inline-flex items-center justify-center"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="w-4 h-4"
                        aria-hidden="true"
                      >
                        <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
                      </svg>
                    </a>
                  )}
                  {ytUrl && (
                    <a
                      href={ytUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="YouTube"
                      title="YouTube"
                      className="w-9 h-9 rounded-full border border-[#641D27] text-[#FAF5EE] hover:bg-[#FAF5EE] hover:text-[#4A0D15] hover:border-[#FAF5EE] transition-colors inline-flex items-center justify-center"
                    >
                      <Youtube className="w-4 h-4" />
                    </a>
                  )}
                </div>
              );
            })()}
          </div>

          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-[11px] tracking-[0.22em] uppercase text-[#CBBAB2] font-sans font-semibold">
              {language === 'bn' ? 'কালেকশন' : 'Collections'}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#EFE7DF]">
              {['Shirts', 'Panjabi', 'Jackets', 'Pants', 'Formal Shoes', 'Watches'].map((cat) => (
                <li key={cat}>
                  <button
                    type="button"
                    onClick={() => onNavigate('shop', cat)}
                    className="hover:text-white hover:underline underline-offset-4 transition-colors"
                  >
                    {cat}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-[11px] tracking-[0.22em] uppercase text-[#CBBAB2] font-sans font-semibold">
              {language === 'bn' ? 'কাস্টমার কেয়ার' : 'Client Care'}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#EFE7DF]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('track-order')}
                  className="hover:text-white hover:underline underline-offset-4"
                >
                  {t(language, 'trackOrder')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('journal')}
                  className="hover:text-white hover:underline underline-offset-4"
                >
                  {t(language, 'journal')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('philosophy')}
                  className="hover:text-white hover:underline underline-offset-4"
                >
                  {t(language, 'ourPhilosophy')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('wishlist')}
                  className="hover:text-white hover:underline underline-offset-4"
                >
                  {t(language, 'wishlist')}
                </button>
              </li>
              <li>
                <a
                  href={`https://wa.me/${websiteSettings.whatsappNumber.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white hover:underline underline-offset-4"
                >
                  WhatsApp Concierge
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenAdminLogin}
                  className="hover:text-white hover:underline underline-offset-4 text-[#E3D5CC]"
                >
                  {isAdmin
                    ? language === 'bn'
                      ? 'অ্যাডমিন ড্যাশবোর্ড'
                      : 'Admin Dashboard'
                    : language === 'bn'
                    ? 'অ্যাডমিন লগইন'
                    : 'Admin Login'}
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <h3 className="text-[11px] tracking-[0.22em] uppercase text-[#CBBAB2] font-sans font-semibold">
              {t(language, 'newsletterTitle')}
            </h3>
            <p className="text-sm text-[#CBBAB2] leading-relaxed">
              {t(language, 'newsletterSubtitle')}
            </p>
            <form onSubmit={handleSubscribe} className="flex border border-[#641923] bg-[#440C14]">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@domain.com"
                required
                className="w-full px-3.5 py-2.5 bg-transparent text-sm text-[#FAF5EE] placeholder:text-[#B9A49A] focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 bg-[#FAF5EE] text-[#4A0D15] text-xs tracking-[0.18em] uppercase font-semibold hover:bg-[#EFE7DF] transition-colors shrink-0 disabled:opacity-50"
              >
                {submitting ? '...' : t(language, 'subscribe')}
              </button>
            </form>
            {statusMessage && <p className="text-xs text-[#EFE7DF]">{statusMessage}</p>}
            <p className="text-[11px] text-[#A8948C]">
              Payment accepted: Cash on Delivery · bKash · Nagad (BDT ৳)
            </p>
          </div>
        </div>

        <div className="mt-14 pt-8 border-t border-[#591821] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#C4B0A4]">
          <p>
            © {new Date().getFullYear()} {websiteSettings.brandName} — {websiteSettings.tagline}. All rights reserved.
          </p>
          <div className="flex items-center gap-5">
            <p className="tracking-[0.16em] uppercase text-[11px] text-[#CBBAB2]">
              Nationwide Delivery · Bangladesh
            </p>
            <button
              type="button"
              onClick={onOpenAdminLogin}
              className="text-[11px] tracking-[0.16em] uppercase text-[#CBBAB2] hover:text-white underline-offset-4 hover:underline transition-colors"
            >
              {isAdmin ? 'Admin Dashboard' : 'Admin Login'}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
