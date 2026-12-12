import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { Language } from '../types/store';

interface OfflineIndicatorProps {
  language: Language;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ language }) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-5 left-4 right-4 sm:right-auto z-50 flex items-center gap-2 bg-[#28090D] text-[#FAF8F5] border border-[#4E161D] px-3.5 py-2 text-xs shadow-xl rounded-xl">
      <WifiOff className="w-3.5 h-3.5 shrink-0 text-amber-400" />
      <span>
        {language === 'bn'
          ? 'অফলাইন মোড — সংরক্ষিত তথ্য দেখানো হচ্ছে।'
          : 'Offline Mode — Cached data is being used.'}
      </span>
    </div>
  );
};
