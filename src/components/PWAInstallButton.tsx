import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Language } from '../types/store';

interface PWAInstallButtonProps {
  language: Language;
  variant?: 'header' | 'banner';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  language,
  variant = 'header',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === 'banner' ? (
        <button
          type="button"
          onClick={handleClick}
          className="w-full py-3 px-4 rounded-2xl border border-[#28090D] bg-[#F5F1EC] text-[#28090D] text-xs tracking-[0.16em] uppercase font-semibold flex items-center justify-center gap-2 hover:bg-[#28090D] hover:text-[#FAF8F5] transition-colors"
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          {language === 'bn'
            ? 'অ্যাডমিন প্যানেল অ্যাপ হিসেবে ইন্সটল করুন'
            : 'Install Admin App on Phone'}
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#28090D] text-[#FAF8F5] text-[11px] tracking-[0.14em] uppercase font-semibold hover:bg-[#3D1117] transition-colors shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden xs:inline">
            {language === 'bn' ? 'অ্যাপ ইন্সটল' : 'Install App'}
          </span>
          <span className="xs:hidden">{language === 'bn' ? 'অ্যাপ' : 'App'}</span>
        </button>
      )}

      {showGuide && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#23070A]/60 p-4 text-[#28090D]">
          <div className="w-full max-w-sm bg-[#FFFDF9] border border-[#E4DCD4] rounded-3xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] tracking-[0.22em] uppercase text-[#6E5B59]">
                  ORZEN ADMIN APP
                </p>
                <h3 className="font-editorial text-xl font-medium mt-0.5">
                  {isIOS
                    ? language === 'bn'
                      ? 'iPhone / iPad-এ ইন্সটল করুন'
                      : 'Install on iPhone / iPad'
                    : language === 'bn'
                      ? 'মোবাইলে অ্যাপ হিসেবে সেভ করুন'
                      : 'Install ORZEN Admin App'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 text-[#554341] hover:text-[#28090D]"
                aria-label="Close install guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2 text-xs text-[#554341] leading-relaxed list-decimal list-inside">
                <li>
                  {language === 'bn'
                    ? 'Safari ব্রাউজারে এই পেজটি খুলুন এবং নিচের Share (↑) বাটনে চাপ দিন।'
                    : 'Open this page in Safari and tap the Share (↑) icon.'}
                </li>
                <li>
                  {language === 'bn'
                    ? 'নিচে স্ক্রল করে "Add to Home Screen" সিলেক্ট করুন এবং Add চাপুন।'
                    : 'Scroll down, tap "Add to Home Screen", then tap Add.'}
                </li>
              </ol>
            ) : (
              <ol className="space-y-2 text-xs text-[#554341] leading-relaxed list-decimal list-inside">
                <li>
                  {language === 'bn'
                    ? 'এই পেজটি Google Chrome ব্রাউজারের নতুন ট্যাবে খুলুন (অন্য অ্যাপের ভেতর থেকে নয়)।'
                    : 'Open this page in Google Chrome (not inside another app frame).'}
                </li>
                <li>
                  {language === 'bn'
                    ? 'উপরের ডানদিকের ৩-ডট (⋮) মেনুতে চাপ দিয়ে "Install app" বা "Add to Home screen" সিলেক্ট করুন।'
                    : 'Tap Chrome’s top-right menu (⋮) and choose "Install app" or "Add to Home screen".'}
                </li>
                <li>
                  {language === 'bn'
                    ? 'হোম স্ক্রিনে ORZEN Admin আইকন চলে আসবে—ভিতরে ঢুকলেই সরাসরি ড্যাশবোর্ড খুলবে।'
                    : 'The ORZEN Admin icon will appear on your home screen like a native app.'}
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-xl bg-[#28090D] text-[#FAF8F5] text-xs tracking-[0.18em] uppercase font-semibold hover:bg-[#3D1117]"
            >
              {language === 'bn' ? 'বুঝেছি' : 'Got It'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
