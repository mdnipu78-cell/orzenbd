import React from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { CartItem, Language, ShippingSettings } from '../types/store';
import { formatBDT, t } from '../lib/i18n';
import { SmartImage } from './SmartImage';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  language: Language;
  shippingSettings: ShippingSettings;
  onUpdateQty: (index: number, qty: number) => void;
  onRemoveItem: (index: number) => void;
  onCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  items,
  language,
  shippingSettings,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
}) => {
  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const freeThreshold = shippingSettings.freeShippingThreshold || 0;
  const remainingForFree = Math.max(0, freeThreshold - subtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#23070A]/55 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <aside className="relative z-10 w-full max-w-md bg-[#FAF8F5] text-[#2B090C] h-full flex flex-col border-l border-[#E4DCD3] shadow-2xl">
        <div className="px-6 py-5 border-b border-[#E4DCD3] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#2B090C]" />
            <h2 className="text-xs tracking-[0.24em] uppercase font-semibold">
              {language === 'bn' ? 'শপিং ব্যাগ' : 'Shopping Bag'} ({items.reduce((a, b) => a + b.quantity, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#5C4948] hover:text-[#2B090C]"
            aria-label="Close bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {freeThreshold > 0 && items.length > 0 && (
          <div className="px-6 py-3 bg-[#F3EDE6] border-b border-[#E4DCD3] text-xs text-[#4A3938]">
            {remainingForFree === 0
              ? language === 'bn'
                ? 'আপনার অর্ডার ফ্রি এক্সপ্রেস ডেলিভারির জন্য যোগ্য।'
                : 'Your order qualifies for complimentary express delivery.'
              : language === 'bn'
                ? `ফ্রি ডেলিভারির জন্য আরও ${formatBDT(remainingForFree)} যোগ করুন`
                : `Add ${formatBDT(remainingForFree)} more for complimentary delivery`}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5 divide-y divide-[#E4DCD3]">
          {items.length === 0 ? (
            <div className="py-20 text-center space-y-4">
              <p className="text-sm text-[#5C4948]">{t(language, 'emptyBag')}</p>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-3 border border-[#2B090C] text-xs tracking-[0.2em] uppercase hover:bg-[#2B090C] hover:text-[#FAF8F5] transition-colors"
              >
                {t(language, 'exploreCollection')}
              </button>
            </div>
          ) : (
            items.map((item, idx) => (
              <div
                key={`${item.productId}-${item.size}-${item.color}`}
                className="py-4 flex gap-4"
              >
                <div className="w-20 h-24 bg-[#F3EDE6] border border-[#E4DCD3] shrink-0 overflow-hidden">
                  <SmartImage
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-[#2B090C] truncate">{item.name}</p>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(idx)}
                        className="text-[#7D6B69] hover:text-[#2B090C] p-0.5"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-[#7D6B69] mt-0.5">
                      {item.size} · {item.color}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#E4DCD3] bg-[#FFFDF9]">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(idx, item.quantity - 1)}
                        className="px-2 py-1 hover:bg-[#F3EDE6]"
                        aria-label="Decrease"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2.5 text-xs tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(idx, Math.min(item.maxStock || 99, item.quantity + 1))}
                        className="px-2 py-1 hover:bg-[#F3EDE6]"
                        aria-label="Increase"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="text-sm font-semibold tabular-nums">
                      {formatBDT(item.price * item.quantity)}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-6 border-t border-[#E4DCD3] bg-[#F3EDE6] space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#5C4948] uppercase tracking-[0.16em] text-xs">
                {t(language, 'subtotal')}
              </span>
              <span className="text-lg font-semibold tabular-nums">{formatBDT(subtotal)}</span>
            </div>
            <button
              type="button"
              onClick={onCheckout}
              className="w-full py-3.5 bg-[#2B090C] text-[#FAF8F5] text-xs tracking-[0.22em] uppercase font-semibold hover:bg-[#421116] transition-colors inline-flex items-center justify-center gap-2"
            >
              {language === 'bn' ? 'চেকআউট করুন' : 'Proceed to Checkout'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
