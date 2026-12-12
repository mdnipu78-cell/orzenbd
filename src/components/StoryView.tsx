import React from 'react';
import { ArrowRight } from 'lucide-react';
import { AppView, Language, WebsiteSettings } from '../types/store';
import { IMG_ATELIER, IMG_HERO } from '../data/defaults';
import { SmartImage } from './SmartImage';

interface StoryViewProps {
  language: Language;
  websiteSettings: WebsiteSettings;
  onNavigate: (view: AppView) => void;
}

export const StoryView: React.FC<StoryViewProps> = ({
  language,
  websiteSettings,
  onNavigate,
}) => {
  return (
    <div className="bg-[#F5EFE8] text-[#33080E]">
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 text-center">
        <p className="text-[11px] tracking-[0.28em] uppercase text-[#4A0D15] font-semibold mb-4">
          ORZEN — THE ART OF STYLE
        </p>
        <h1 className="font-editorial text-4xl sm:text-6xl font-medium leading-tight mb-6 text-[#33080E]">
          {language === 'bn'
            ? 'আধুনিক পুরুষের নীরব আভিজাত্য'
            : 'Disciplined Tailoring in Oxblood, Ivory & Stone'}
        </h1>
        <p className="text-base sm:text-lg text-[#5D413E] max-w-2xl mx-auto leading-relaxed">
          {language === 'bn'
            ? 'ঢাকা থেকে সারা বাংলাদেশে—ORZEN তৈরি করে এমন পোশাক যা সময়ের সাথে আরও প্রাসঙ্গিক হয়ে ওঠে।'
            : 'ORZEN crafts menswear essentials anchored by proportion, fine long-staple cotton, merino wool, and handcrafted leather.'}
        </p>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-8 pb-20">
        <div className="aspect-[4/3] border border-[#D8C9BA] bg-[#EAE0D4] overflow-hidden">
          <SmartImage src={IMG_ATELIER} alt="ORZEN Atelier" className="w-full h-full object-cover" />
        </div>
        <div className="aspect-[4/3] border border-[#D8C9BA] bg-[#EAE0D4] overflow-hidden">
          <SmartImage src={IMG_HERO} alt="ORZEN Editorial" className="w-full h-full object-cover" />
        </div>
      </section>

      <section className="bg-[#EAE0D4] border-y border-[#D8C9BA] py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-10">
          <div className="space-y-3">
            <h2 className="font-editorial text-2xl font-medium text-[#33080E]">
              {language === 'bn' ? 'ডেলিভারি প্রতিশ্রুতি' : 'Nationwide Dispatch'}
            </h2>
            <p className="text-sm text-[#5D413E] leading-relaxed">{websiteSettings.deliveryPolicy}</p>
          </div>
          <div className="space-y-3">
            <h2 className="font-editorial text-2xl font-medium text-[#33080E]">
              {language === 'bn' ? 'সহজ এক্সচেঞ্জ ও রিটার্ন' : '7-Day Exchange Policy'}
            </h2>
            <p className="text-sm text-[#5D413E] leading-relaxed">{websiteSettings.returnPolicy}</p>
          </div>
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#4A0D15] text-[#FAF5EE] text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#60141E] transition-colors"
          >
            {language === 'bn' ? 'কালেকশন দেখুন' : 'Explore Collection'}
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('journal')}
            className="inline-flex items-center gap-2 px-7 py-3.5 border border-[#4A0D15] text-[#4A0D15] text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#4A0D15] hover:text-[#FAF5EE] transition-colors"
          >
            {language === 'bn' ? 'জার্নাল ও ভিডিও দেখুন' : 'Watch Journal & Films'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
};
