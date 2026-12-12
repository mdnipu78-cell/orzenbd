import React, { useState } from 'react';
import {
  Heart,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AppView, Language, WebsiteSettings } from '../types/store';
import { t } from '../lib/i18n';
import { OrzenLogo } from './OrzenLogo';

interface HeaderProps {
  currentView: AppView;
  language: Language;
  onToggleLanguage: (lang: Language) => void;
  onNavigate: (view: AppView, category?: string) => void;
  bagCount: number;
  wishlistCount: number;
  onOpenBag: () => void;
  isAdmin: boolean;
  userEmail?: string | null;
  searchQuery: string;
  onSearchSubmit: (q: string) => void;
  websiteSettings: WebsiteSettings;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  language,
  onToggleLanguage,
  onNavigate,
  bagCount,
  wishlistCount,
  onOpenBag,
  isAdmin,
  userEmail,
  searchQuery,
  onSearchSubmit,
  websiteSettings,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchQuery);

  const navItems: { label: string; view: AppView }[] = [
    { label: t(language, 'home'), view: 'home' },
    { label: t(language, 'shop'), view: 'shop' },
    { label: t(language, 'journal'), view: 'journal' },
    { label: t(language, 'trackOrder'), view: 'track-order' },
    { label: t(language, 'philosophy'), view: 'philosophy' },
  ];

  const handleSearchForm = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(localSearch);
    setSearchOpen(false);
  };

  return (
    <>
      <div className="bg-[#4A0D15] text-[#FAF5EE] border-b border-[#641923]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-8 flex items-center justify-between text-[10px] sm:text-[11px] tracking-[0.2em] uppercase">
          <span className="truncate font-medium">
            {language === 'bn'
              ? 'ORZEN অ্যাটেলিয়ার · সারা বাংলাদেশে কুরিয়ার ডেলিভারি'
              : 'ORZEN ATELIER · NATIONWIDE EXPRESS DELIVERY'}
          </span>
          <span className="hidden sm:inline text-[#E6D6C7] tracking-[0.16em]">
            {language === 'bn' ? 'ক্যাশ অন ডেলিভারি · বিকাশ · নগদ' : 'COD · BKASH · NAGAD (BDT ৳)'}
          </span>
        </div>
      </div>

      <header className="sticky top-0 z-40 bg-[#F4EDE4]/95 backdrop-blur-sm border-b border-[#D8C9BA] text-[#33080E]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#4A0D15] hover:bg-[#EAE0D4]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="text-left focus:outline-none"
              aria-label="ORZEN Home"
            >
              <OrzenLogo
                variant="dark"
                size="md"
                logoUrl={websiteSettings.logoUrl}
              />
            </button>
          </div>

          <nav className="hidden lg:flex items-center gap-8" aria-label="Main navigation">
            {navItems.map((item) => {
              const active = currentView === item.view;
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => onNavigate(item.view)}
                  className={`whitespace-nowrap text-xs tracking-[0.2em] uppercase transition-colors py-1 border-b-2 ${
                    active
                      ? 'text-[#4A0D15] border-[#4A0D15] font-semibold'
                      : 'text-[#5C413E] border-transparent hover:text-[#4A0D15]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className={`whitespace-nowrap inline-flex items-center gap-1.5 text-xs tracking-[0.18em] uppercase py-1 border-b-2 ${
                currentView === 'admin'
                  ? 'text-[#4A0D15] border-[#4A0D15] font-semibold'
                  : 'text-[#4A0D15]/85 border-transparent hover:text-[#4A0D15]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {t(language, 'admin')}
            </button>
          )}
        </nav>

        <div className="flex items-center gap-1 sm:gap-2.5">
          <div className="hidden sm:flex items-center border border-[#D8C9BA] bg-[#FAF5EE] text-[11px] tracking-[0.14em] uppercase mr-1">
            <button
              type="button"
              onClick={() => onToggleLanguage('en')}
              className={`px-2 py-1 transition-colors ${
                language === 'en' ? 'bg-[#4A0D15] text-[#FAF5EE]' : 'text-[#5C413E] hover:text-[#4A0D15]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onToggleLanguage('bn')}
              className={`px-2 py-1 transition-colors ${
                language === 'bn' ? 'bg-[#4A0D15] text-[#FAF5EE]' : 'text-[#5C413E] hover:text-[#4A0D15]'
              }`}
            >
              বাং
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            className="p-2 text-[#4A0D15] hover:bg-[#EAE0D4] transition-colors"
            aria-label="Search products"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('wishlist')}
            className="relative p-2 text-[#4A0D15] hover:bg-[#EAE0D4] transition-colors"
            aria-label="Wishlist"
          >
            <Heart className="w-4 h-4" />
            {wishlistCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[15px] h-[15px] px-1 bg-[#4A0D15] text-[#FAF5EE] text-[9px] font-semibold flex items-center justify-center tabular-nums">
                {wishlistCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('account')}
            className="p-2 text-[#4A0D15] hover:bg-[#EAE0D4] transition-colors"
            aria-label={userEmail ? `Account (${userEmail})` : 'Sign in or Account'}
            title={userEmail || 'Account'}
          >
            <UserIcon className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenBag}
            className="relative inline-flex items-center gap-2 pl-2.5 pr-3 py-2 bg-[#4A0D15] text-[#FAF5EE] text-xs tracking-[0.16em] uppercase hover:bg-[#60141E] transition-colors whitespace-nowrap"
            aria-label="Shopping Bag"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{language === 'bn' ? 'ব্যাগ' : 'Bag'}</span>
            <span className="tabular-nums font-semibold">({bagCount})</span>
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-[#D8C9BA] bg-[#EAE0D4] py-4 px-4">
          <form onSubmit={handleSearchForm} className="max-w-3xl mx-auto flex items-center gap-3">
            <Search className="w-4 h-4 text-[#5C413E] shrink-0" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder={t(language, 'searchPlaceholder')}
              autoFocus
              className="w-full bg-transparent text-sm text-[#33080E] placeholder:text-[#846D69] focus:outline-none py-1"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#4A0D15] text-[#FAF5EE] text-[11px] tracking-[0.18em] uppercase shrink-0 hover:bg-[#60141E]"
            >
              {language === 'bn' ? 'খুঁজুন' : 'Search'}
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="p-1.5 text-[#5C413E] hover:text-[#4A0D15]"
              aria-label="Close search"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#2E070D]/60"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-[#F5EFE8] text-[#33080E] h-full min-h-screen overflow-y-auto flex flex-col justify-between p-6 border-r border-[#D8C9BA] z-10 shadow-2xl">
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-[#D8C9BA]">
                <OrzenLogo variant="dark" size="sm" logoUrl={websiteSettings.logoUrl} />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="p-1.5 text-[#4A0D15] hover:bg-[#EAE0D4]"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mt-4 flex flex-col">
                {navItems.map((item) => (
                  <button
                    key={item.view}
                    type="button"
                    onClick={() => {
                      onNavigate(item.view);
                      setMobileOpen(false);
                    }}
                    className={`py-3.5 px-2 text-left text-xs tracking-[0.2em] uppercase border-b border-[#D8C9BA] transition-colors ${
                      currentView === item.view
                        ? 'font-bold text-[#4A0D15] bg-[#EAE0D4]'
                        : 'font-medium text-[#33080E] hover:bg-[#EAE0D4]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('wishlist');
                    setMobileOpen(false);
                  }}
                  className={`py-3.5 px-2 text-left text-xs tracking-[0.2em] uppercase border-b border-[#D8C9BA] transition-colors ${
                    currentView === 'wishlist'
                      ? 'font-bold text-[#4A0D15] bg-[#EAE0D4]'
                      : 'font-medium text-[#33080E] hover:bg-[#EAE0D4]'
                  }`}
                >
                  {t(language, 'wishlist')} ({wishlistCount})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('account');
                    setMobileOpen(false);
                  }}
                  className={`py-3.5 px-2 text-left text-xs tracking-[0.2em] uppercase border-b border-[#D8C9BA] transition-colors ${
                    currentView === 'account'
                      ? 'font-bold text-[#4A0D15] bg-[#EAE0D4]'
                      : 'font-medium text-[#33080E] hover:bg-[#EAE0D4]'
                  }`}
                >
                  {userEmail ? userEmail : language === 'bn' ? 'অ্যাকাউন্ট / লগইন' : 'Account / Sign In'}
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('admin');
                      setMobileOpen(false);
                    }}
                    className="py-3.5 px-2 text-left text-xs tracking-[0.2em] uppercase text-[#4A0D15] font-bold flex items-center gap-2 hover:bg-[#EAE0D4]"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#4A0D15]" />
                    {t(language, 'admin')}
                  </button>
                )}
              </div>
            </div>

            <div className="pt-4 mt-6 border-t border-[#D8C9BA] flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.16em] text-[#4A0D15] font-medium">
                Language
              </span>
              <div className="flex border border-[#4A0D15] text-xs">
                <button
                  type="button"
                  onClick={() => onToggleLanguage('en')}
                  className={`px-3 py-1 font-medium ${language === 'en' ? 'bg-[#4A0D15] text-[#FAF5EE]' : 'bg-[#FFFDF9] text-[#4A0D15]'}`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => onToggleLanguage('bn')}
                  className={`px-3 py-1 font-medium ${language === 'bn' ? 'bg-[#4A0D15] text-[#FAF5EE]' : 'bg-[#FFFDF9] text-[#4A0D15]'}`}
                >
                  বাংলা
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
