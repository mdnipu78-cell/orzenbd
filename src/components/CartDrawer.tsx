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
        className="fixed inset-0 bg-[#33080E]/60 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <aside className="relative z-10 w-full max-w-md bg-[#F5EFE8] text-[#33080E] h-full flex flex-col border-l border-[#D8C9BA] shadow-2xl">
        <div className="px-6 py-5 border-b border-[#D8C9BA] bg-[#F4EDE4] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#4A0D15]" />
            <h2 className="text-xs tracking-[0.24em] uppercase font-semibold text-[#33080E]">
              {language === 'bn' ? 'শপিং ব্যাগ' : 'Shopping Bag'} ({items.reduce((a, b) => a + b.quantity, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#5D413E] hover:text-[#4A0D15]"
            aria-label="Close bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {freeThreshold > 0 && items.length > 0 && (
          <div className="px-6 py-3 bg-[#EAE0D4] border-b border-[#D8C9BA] text-xs text-[#4A0D15] font-medium">
            {remainingForFree === 0
              ? language === 'bn'
                ? 'আপনার অর্ডার ফ্রি এক্সপ্রেস ডেলিভারির জন্য যোগ্য।'
                : 'Your order qualifies for complimentary express delivery.'
              : language === 'bn'
                ? `ফ্রি ডেলিভারির জন্য আরও ${formatBDT(remainingForFree)} যোগ করুন`
                : `Add ${formatBDT(remainingForFree)} more for complimentary delivery`}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5 divide-y divide-[#D8C9BA]">
          {items.length === 0 ? (
            <div className="py-20 text-center space-y-4">
              <p className="text-sm text-[#5D413E]">{t(language, 'emptyBag')}</p>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-3 border border-[#4A0D15] text-[#4A0D15] text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#4A0D15] hover:text-[#FAF5EE] transition-colors"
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
                <div className="w-20 h-24 bg-[#EAE0D4] border border-[#D8C9BA] shrink-0 overflow-hidden">
                  <SmartImage
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-[#33080E] truncate">{item.name}</p>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(idx)}
                        className="text-[#7D6360] hover:text-[#4A0D15] p-0.5"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-[#7D6360] mt-0.5">
                      {item.size} · {item.color}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#D8C9BA] bg-[#FAF5EE]">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(idx, item.quantity - 1)}
                        className="px-2 py-1 hover:bg-[#EAE0D4]"
                        aria-label="Decrease"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2.5 text-xs tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(idx, Math.min(item.maxStock || 99, item.quantity + 1))}
                        className="px-2 py-1 hover:bg-[#EAE0D4]"
                        aria-label="Increase"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="text-sm font-semibold tabular-nums text-[#4A0D15]">
                      {formatBDT(item.price * item.quantity)}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-6 border-t border-[#D8C9BA] bg-[#EAE0D4] space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#5D413E] uppercase tracking-[0.16em] text-xs font-medium">
                {t(language, 'subtotal')}
              </span>
              <span className="text-lg font-semibold tabular-nums text-[#4A0D15]">{formatBDT(subtotal)}</span>
            </div>
            <button
              type="button"
              onClick={onCheckout}
              className="w-full py-3.5 bg-[#4A0D15] text-[#FAF5EE] text-xs tracking-[0.22em] uppercase font-semibold hover:bg-[#60141E] transition-colors inline-flex items-center justify-center gap-2"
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
