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
    <div className="bg-[#FAF8F5] text-[#2B090C]">
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 text-center">
        <p className="text-[11px] tracking-[0.28em] uppercase text-[#7D6B69] mb-4">
          ORZEN — THE ART OF STYLE
        </p>
        <h1 className="font-editorial text-4xl sm:text-6xl font-medium leading-tight mb-6">
          {language === 'bn'
            ? 'আধুনিক পুরুষের নীরব আভিজাত্য'
            : 'Disciplined Tailoring in Oxblood, Ivory & Stone'}
        </h1>
        <p className="text-base sm:text-lg text-[#4A3938] max-w-2xl mx-auto leading-relaxed">
          {language === 'bn'
            ? 'ঢাকা থেকে সারা বাংলাদেশে—ORZEN তৈরি করে এমন পোশাক যা সময়ের সাথে আরও প্রাসঙ্গিক হয়ে ওঠে।'
            : 'ORZEN crafts menswear essentials anchored by proportion, fine long-staple cotton, merino wool, and handcrafted leather.'}
        </p>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-8 pb-20">
        <div className="aspect-[4/3] border border-[#E4DCD3] overflow-hidden">
          <SmartImage src={IMG_ATELIER} alt="ORZEN Atelier" className="w-full h-full object-cover" />
        </div>
        <div className="aspect-[4/3] border border-[#E4DCD3] overflow-hidden">
          <SmartImage src={IMG_HERO} alt="ORZEN Editorial" className="w-full h-full object-cover" />
        </div>
      </section>

      <section className="bg-[#F3EDE6] border-y border-[#E4DCD3] py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-10">
          <div className="space-y-3">
            <h2 className="font-editorial text-2xl font-medium">
              {language === 'bn' ? 'ডেলিভারি প্রতিশ্রুতি' : 'Nationwide Dispatch'}
            </h2>
            <p className="text-sm text-[#4A3938] leading-relaxed">{websiteSettings.deliveryPolicy}</p>
          </div>
          <div className="space-y-3">
            <h2 className="font-editorial text-2xl font-medium">
              {language === 'bn' ? 'সহজ এক্সচেঞ্জ ও রিটার্ন' : '7-Day Exchange Policy'}
            </h2>
            <p className="text-sm text-[#4A3938] leading-relaxed">{websiteSettings.returnPolicy}</p>
          </div>
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#2B090C] text-[#FAF8F5] text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#421116]"
          >
            {language === 'bn' ? 'কালেকশন দেখুন' : 'Explore Collection'}
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('journal')}
            className="inline-flex items-center gap-2 px-7 py-3.5 border border-[#2B090C] text-[#2B090C] text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#2B090C] hover:text-[#FAF8F5] transition-colors"
          >
            {language === 'bn' ? 'জার্নাল ও ভিডিও দেখুন' : 'Watch Journal & Films'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
};
