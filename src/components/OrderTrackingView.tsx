import React, { useEffect, useState } from 'react';
import { ExternalLink, PackageSearch, Search, Truck } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { resolveCourierTrackingUrl } from '../lib/couriers';
import { db } from '../lib/firebase';
import { buildTrackingKey, formatBDT, isValidBdPhone, t } from '../lib/i18n';
import { Language, OrderStatus, OrderTrackingRecord } from '../types/store';

interface OrderTrackingViewProps {
  language: Language;
  initialOrderNumber?: string;
  initialPhone?: string;
}

const STATUS_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
];

export const OrderTrackingView: React.FC<OrderTrackingViewProps> = ({
  language,
  initialOrderNumber = '',
  initialPhone = '',
}) => {
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [phone, setPhone] = useState(initialPhone);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<OrderTrackingRecord | null>(null);

  const performLookup = async (ord: string, ph: string) => {
    setError(null);
    setResult(null);
    if (!ord.trim() || !isValidBdPhone(ph)) {
      setError(
        language === 'bn'
          ? 'সঠিক অর্ডার নম্বর এবং ১১ সংখ্যার মোবাইল নম্বর দিন।'
          : 'Enter a valid Order ID and 11-digit Bangladesh phone number.'
      );
      return;
    }

    setLoading(true);
    try {
      const trackingKey = buildTrackingKey(ord, ph);
      const snap = await getDoc(doc(db, 'orderTracking', trackingKey));
      if (!snap.exists()) {
        setError(
          language === 'bn'
            ? 'এই অর্ডার আইডি ও নম্বরের সাথে কোনো অর্ডার মেলেনি।'
            : 'No matching order found for that Order ID and phone number.'
        );
      } else {
        setResult(snap.data() as OrderTrackingRecord);
      }
    } catch {
      setError(
        language === 'bn' ? 'অর্ডার তথ্য যাচাই করা যায়নি।' : 'Unable to retrieve tracking details.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrderNumber && initialPhone) {
      performLookup(initialOrderNumber, initialPhone);
    }
  }, [initialOrderNumber, initialPhone]);

  const currentStepIdx = result ? STATUS_STEPS.indexOf(result.orderStatus) : -1;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 sm:py-20 text-[#33080E]">
      <div className="text-center mb-10">
        <PackageSearch className="w-8 h-8 mx-auto mb-3 text-[#4A0D15]" />
        <p className="text-[11px] tracking-[0.26em] uppercase text-[#4A0D15] font-semibold mb-2">
          ORZEN CLIENT CARE
        </p>
        <h1 className="font-editorial text-3xl sm:text-5xl font-medium mb-3 text-[#33080E]">
          {t(language, 'trackTitle')}
        </h1>
        <p className="text-sm text-[#5D413E]">{t(language, 'trackSubtitle')}</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          performLookup(orderNumber, phone);
        }}
        className="border border-[#D8C9BA] bg-[#EAE0D4] p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-12 gap-4"
      >
        <div className="sm:col-span-5">
          <label className="block text-[11px] tracking-[0.16em] uppercase font-semibold mb-1.5 text-[#33080E]">
            Order ID
          </label>
          <input
            type="text"
            placeholder="ORZ-123456"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 bg-[#FAF5EE] border border-[#D8C9BA] text-sm uppercase focus:outline-none focus:border-[#4A0D15]"
          />
        </div>
        <div className="sm:col-span-5">
          <label className="block text-[11px] tracking-[0.16em] uppercase font-semibold mb-1.5 text-[#33080E]">
            Phone Number
          </label>
          <input
            type="tel"
            placeholder="017XXXXXXXX"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 bg-[#FAF5EE] border border-[#D8C9BA] text-sm focus:outline-none focus:border-[#4A0D15]"
          />
        </div>
        <div className="sm:col-span-2 flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-[#4A0D15] text-[#FAF5EE] text-xs tracking-[0.18em] uppercase font-semibold hover:bg-[#60141E] inline-flex items-center justify-center gap-1.5 h-[42px] transition-colors"
          >
            <Search className="w-3.5 h-3.5" />
            {loading ? '...' : 'Track'}
          </button>
        </div>
      </form>

      {error && (
        <div className="mt-6 border border-[#4A0D15] bg-[#FAF5EE] p-4 text-sm text-[#4A0D15] font-medium">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-8 border border-[#D8C9BA] bg-[#FAF5EE] p-6 sm:p-8 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D8C9BA] pb-5">
            <div>
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#7D6360]">
                Order {result.orderNumber}
              </p>
              <h2 className="font-editorial text-2xl font-medium mt-1 text-[#33080E]">
                Status: {result.orderStatus}
              </h2>
            </div>
            <div className="text-right text-xs">
              <p className="text-[#7D6360]">Payment: {result.paymentMethod} ({result.paymentStatus})</p>
              <p className="text-base font-semibold tabular-nums mt-0.5 text-[#4A0D15]">
                {formatBDT(result.total)}
              </p>
            </div>
          </div>

          {result.orderStatus === 'Cancelled' ? (
            <div className="p-4 bg-[#EAE0D4] border border-[#D8C9BA] text-sm text-[#5D413E]">
              This order has been cancelled.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {STATUS_STEPS.map((step, i) => {
                const completed = i <= currentStepIdx;
                return (
                  <div
                    key={step}
                    className={`p-3 border text-center text-xs ${
                      completed
                        ? 'border-[#4A0D15] bg-[#4A0D15] text-[#FAF5EE] font-semibold'
                        : 'border-[#D8C9BA] bg-[#EAE0D4] text-[#7D6360]'
                    }`}
                  >
                    {step}
                  </div>
                );
              })}
            </div>
          )}

          {(result.courierName || result.courierTrackingId) && (() => {
            const liveUrl = resolveCourierTrackingUrl(
              result.courierCode,
              result.courierTrackingId,
              result.courierTrackingUrl
            );
            return (
              <div className="border border-[#4A0D15] bg-[#EAE0D4] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Truck className="w-5 h-5 text-[#4A0D15] mt-0.5 shrink-0" />
                  <div className="space-y-1 text-xs">
                    <p className="text-[10px] tracking-[0.2em] uppercase text-[#4A0D15] font-semibold">
                      {language === 'bn' ? 'কুরিয়ার ডিসপ্যাচ তথ্য' : 'Courier Dispatch Details'}
                    </p>
                    <p className="text-sm font-semibold text-[#33080E]">
                      {result.courierName || 'Courier Partner'}
                    </p>
                    {result.courierTrackingId && (
                      <p className="text-[#5D413E] tabular-nums">
                        {language === 'bn' ? 'ট্র্যাকিং / CN নম্বর:' : 'Consignment / CN:'}{' '}
                        <span className="font-semibold text-[#4A0D15]">{result.courierTrackingId}</span>
                      </p>
                    )}
                    {result.courierDispatchedAt && (
                      <p className="text-[11px] text-[#7D6360]">
                        {language === 'bn' ? 'হ্যান্ডওভার:' : 'Dispatched:'}{' '}
                        {new Date(result.courierDispatchedAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </div>
                {liveUrl && (
                  <a
                    href={liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#4A0D15] text-[#FAF5EE] text-xs tracking-[0.16em] uppercase font-semibold hover:bg-[#60141E] shrink-0 transition-colors"
                  >
                    <span>{language === 'bn' ? 'লাইভ কুরিয়ার ট্র্যাকিং' : 'Track Parcel Live'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            );
          })()}

          <div className="space-y-3">
            <h3 className="text-[11px] tracking-[0.2em] uppercase font-semibold text-[#4A0D15]">
              Pieces in This Order
            </h3>
            <div className="divide-y divide-[#D8C9BA] border-t border-b border-[#D8C9BA]">
              {result.items.map((item, idx) => (
                <div key={idx} className="py-3 flex justify-between text-sm">
                  <div>
                    <p className="font-medium text-[#33080E]">{item.name}</p>
                    <p className="text-xs text-[#7D6360]">
                      {item.size} · {item.color} × {item.quantity}
                    </p>
                  </div>
                  <p className="font-semibold tabular-nums text-[#4A0D15]">
                    {formatBDT(item.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>
            <div className="text-xs text-[#5D413E] flex justify-between pt-2">
              <span>Destination: {result.area ? `${result.area}, ` : ''}{result.district}</span>
              <span>Channel: {result.orderChannel.toUpperCase()}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
