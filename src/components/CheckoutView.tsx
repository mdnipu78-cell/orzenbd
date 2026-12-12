import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { collection, doc, writeBatch } from 'firebase/firestore';
import { trackInitiateCheckoutEvent, trackPurchaseEvent } from '../lib/analytics';
import { auth, db } from '../lib/firebase';
import {
  BD_DISTRICTS,
  buildTrackingKey,
  formatBDT,
  isValidBdPhone,
  normalizeBdPhone,
  t,
} from '../lib/i18n';
import {
  CartItem,
  Coupon,
  CustomerProfile,
  Language,
  Order,
  PaymentMethod,
  ShippingSettings,
  WebsiteSettings,
} from '../types/store';
import { SmartImage } from './SmartImage';

interface CheckoutViewProps {
  language: Language;
  items: CartItem[];
  coupons: Coupon[];
  shippingSettings: ShippingSettings;
  websiteSettings: WebsiteSettings;
  customerProfile: CustomerProfile | null;
  onOrderSuccess: (order: Order) => void;
  onTrackOrder: (orderNumber: string, phone: string) => void;
  onBackToShop: () => void;
}

export const CheckoutView: React.FC<CheckoutViewProps> = ({
  language,
  items,
  coupons,
  shippingSettings,
  websiteSettings,
  customerProfile,
  onOrderSuccess,
  onTrackOrder,
  onBackToShop,
}) => {
  const [customerName, setCustomerName] = useState(
    customerProfile?.displayName || auth.currentUser?.displayName || ''
  );
  const [phone, setPhone] = useState(customerProfile?.phone || '');
  const [email, setEmail] = useState(
    customerProfile?.email || auth.currentUser?.email || ''
  );
  const [district, setDistrict] = useState(customerProfile?.district || 'Dhaka');
  const [area, setArea] = useState(customerProfile?.area || '');
  const [address, setAddress] = useState(customerProfile?.address || '');
  const [notes, setNotes] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [transactionId, setTransactionId] = useState('');
  const [senderNumber, setSenderNumber] = useState('');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [whatsappUrl, setWhatsappUrl] = useState<string | null>(null);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const discountAmount = useMemo(() => {
    if (!appliedCoupon) return 0;
    if (subtotal < (appliedCoupon.minOrderAmount || 0)) return 0;
    if (appliedCoupon.discountType === 'percent') {
      return Math.round((subtotal * appliedCoupon.value) / 100);
    }
    return Math.min(subtotal, appliedCoupon.value);
  }, [appliedCoupon, subtotal]);

  const deliveryCharge = useMemo(() => {
    if (
      shippingSettings.freeShippingThreshold > 0 &&
      subtotal - discountAmount >= shippingSettings.freeShippingThreshold
    ) {
      return 0;
    }
    return district === 'Dhaka'
      ? shippingSettings.insideDhakaCharge
      : shippingSettings.outsideDhakaCharge;
  }, [district, subtotal, discountAmount, shippingSettings]);

  const total = Math.max(0, subtotal - discountAmount + deliveryCharge);
  const checkoutTrackedRef = useRef(false);

  useEffect(() => {
    if (!checkoutTrackedRef.current && items.length > 0 && !placedOrder) {
      checkoutTrackedRef.current = true;
      trackInitiateCheckoutEvent(items, total);
    }
  }, [items, total, placedOrder]);

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    const match = coupons.find((c) => c.isActive && c.code.toUpperCase() === code);
    if (!match) {
      setAppliedCoupon(null);
      setCouponMessage(
        language === 'bn' ? 'কুপন কোডটি সঠিক নয় বা মেয়াদ শেষ।' : 'Invalid or inactive coupon code.'
      );
      return;
    }
    if (match.expiresAt && new Date(match.expiresAt) < new Date()) {
      setAppliedCoupon(null);
      setCouponMessage(language === 'bn' ? 'কুপনের মেয়াদ শেষ।' : 'This coupon has expired.');
      return;
    }
    if (subtotal < (match.minOrderAmount || 0)) {
      setAppliedCoupon(null);
      setCouponMessage(
        language === 'bn'
          ? `ন্যূনতম অর্ডার ${formatBDT(match.minOrderAmount)} প্রয়োজন।`
          : `Minimum order of ${formatBDT(match.minOrderAmount)} required.`
      );
      return;
    }
    setAppliedCoupon(match);
    setCouponMessage(
      language === 'bn' ? `কুপন ${match.code} প্রয়োগ হয়েছে।` : `Coupon ${match.code} applied.`
    );
  };

  const buildWhatsappLink = (order: Order) => {
    const num = websiteSettings.whatsappNumber.replace(/\D/g, '');
    const lines = [
      `*ORZEN — NEW ORDER (${order.orderNumber})*`,
      `Customer: ${order.customerName}`,
      `Phone: ${order.phone}`,
      `Address: ${order.address}, ${order.area}, ${order.district}`,
      `Payment: ${order.paymentMethod}${order.transactionId ? ` (TrxID: ${order.transactionId})` : ''}`,
      '',
      '*Items:*',
      ...order.items.map(
        (i) => `- ${i.name} (${i.size} / ${i.color}) × ${i.quantity} = ${formatBDT(i.price * i.quantity)}`
      ),
      '',
      `Subtotal: ${formatBDT(order.subtotal)}`,
      order.discountAmount > 0 ? `Discount: -${formatBDT(order.discountAmount)}` : '',
      `Delivery: ${formatBDT(order.deliveryCharge)}`,
      `*Total Payable: ${formatBDT(order.total)}*`,
    ]
      .filter(Boolean)
      .join('\n');
    return `https://wa.me/${num}?text=${encodeURIComponent(lines)}`;
  };

  const submitOrder = async (channel: 'web' | 'whatsapp') => {
    setErrorMsg(null);
    if (items.length === 0) return;

    if (!customerName.trim() || !address.trim() || !area.trim()) {
      setErrorMsg(
        language === 'bn'
          ? 'দয়া করে নাম, এলাকা এবং বিস্তারিত ঠিকানা পূরণ করুন।'
          : 'Please complete your full name, area, and street address.'
      );
      return;
    }

    if (!isValidBdPhone(phone)) {
      setErrorMsg(
        language === 'bn'
          ? 'সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।'
          : 'Please enter a valid 11-digit Bangladesh mobile number (e.g., 017XXXXXXXX).'
      );
      return;
    }

    if ((paymentMethod === 'bKash' || paymentMethod === 'Nagad') && !transactionId.trim()) {
      setErrorMsg(
        language === 'bn'
          ? `${paymentMethod} পেমেন্টের জন্য Transaction ID লিখুন।`
          : `Please provide your ${paymentMethod} Transaction ID for payment verification.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const cleanPhone = normalizeBdPhone(phone);
      const orderNumber = `ORZ-${Math.floor(100000 + Math.random() * 900000)}`;
      const trackingKey = buildTrackingKey(orderNumber, cleanPhone);
      const now = new Date().toISOString();

      const initialPaymentStatus =
        paymentMethod === 'COD' ? 'Pending' : 'Verification Pending';

      const orderDocRef = doc(collection(db, 'orders'));
      const orderItems = items.map((i) => ({
        productId: i.productId,
        name: i.name,
        sku: i.sku,
        price: i.price,
        size: i.size,
        color: i.color,
        quantity: i.quantity,
        image: i.image,
      }));

      const orderPayload: Omit<Order, 'id'> = {
        orderNumber,
        trackingKey,
        customerId: auth.currentUser?.uid || null,
        customerName: customerName.trim(),
        phone: cleanPhone,
        email: email.trim() || '',
        district,
        area: area.trim(),
        address: address.trim(),
        notes: notes.trim(),
        items: orderItems,
        subtotal,
        discountAmount,
        couponCode: appliedCoupon?.code || '',
        deliveryCharge,
        total,
        paymentMethod,
        paymentStatus: initialPaymentStatus,
        transactionId: transactionId.trim(),
        senderNumber: senderNumber.trim(),
        orderStatus: 'Pending',
        orderChannel: channel,
        stockDeducted: false,
        createdAt: now,
        updatedAt: now,
      };

      const batch = writeBatch(db);
      batch.set(orderDocRef, orderPayload);

      batch.set(doc(db, 'orderTracking', trackingKey), {
        orderNumber,
        orderStatus: 'Pending',
        paymentStatus: initialPaymentStatus,
        paymentMethod,
        district,
        area: area.trim(),
        total,
        deliveryCharge,
        discountAmount,
        orderChannel: channel,
        items: orderItems.map((i) => ({
          name: i.name,
          size: i.size,
          color: i.color,
          quantity: i.quantity,
          price: i.price,
        })),
        createdAt: now,
        updatedAt: now,
      });

      batch.set(doc(collection(db, 'paymentRecords')), {
        orderNumber,
        method: paymentMethod,
        amount: total,
        status: initialPaymentStatus,
        transactionId: transactionId.trim(),
        senderNumber: senderNumber.trim(),
        createdAt: now,
        updatedAt: now,
      });

      await batch.commit();

      const fullOrder: Order = { id: orderDocRef.id, ...orderPayload };
      trackPurchaseEvent(fullOrder);
      if (channel === 'whatsapp') {
        setWhatsappUrl(buildWhatsappLink(fullOrder));
      }
      setPlacedOrder(fullOrder);
      onOrderSuccess(fullOrder);
    } catch (err) {
      console.error('Order submit error:', err);
      setErrorMsg(
        language === 'bn'
          ? 'অর্ডার সম্পন্ন করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
          : 'Unable to submit order right now. Please verify your details and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-[#33080E]">
        <div className="border border-[#D8C9BA] bg-[#EAE0D4] p-8 sm:p-10 space-y-6">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-7 h-7 text-[#4A0D15]" />
            <div>
              <p className="text-[11px] tracking-[0.22em] uppercase text-[#4A0D15] font-semibold">
                ORZEN ORDER RECEIVED
              </p>
              <h1 className="font-editorial text-3xl font-medium text-[#33080E]">
                {language === 'bn' ? 'আপনার অর্ডার সফলভাবে গৃহীত হয়েছে' : 'Thank You for Your Order'}
              </h1>
            </div>
          </div>

          <div className="bg-[#FAF5EE] border border-[#D8C9BA] p-5 grid grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-[#7D6360] uppercase tracking-[0.14em] mb-1">Order ID</p>
              <p className="text-base font-semibold tabular-nums text-[#4A0D15]">{placedOrder.orderNumber}</p>
            </div>
            <div>
              <p className="text-[#7D6360] uppercase tracking-[0.14em] mb-1">Total Payable</p>
              <p className="text-base font-semibold tabular-nums text-[#4A0D15]">{formatBDT(placedOrder.total)}</p>
            </div>
            <div>
              <p className="text-[#7D6360] uppercase tracking-[0.14em] mb-1">Payment Status</p>
              <p className="font-medium text-[#33080E]">
                {placedOrder.paymentMethod} · {placedOrder.paymentStatus}
              </p>
            </div>
            <div>
              <p className="text-[#7D6360] uppercase tracking-[0.14em] mb-1">Channel</p>
              <p className="font-medium uppercase text-[#33080E]">{placedOrder.orderChannel}</p>
            </div>
          </div>

          {whatsappUrl && (
            <div className="border border-[#4A0D15] bg-[#FAF5EE] p-5 space-y-3">
              <p className="text-xs text-[#5D413E]">
                {language === 'bn'
                  ? 'আপনার অর্ডার ডাটাবেজে সংরক্ষিত হয়েছে। এখন সরাসরি WhatsApp-এ অর্ডার পাঠাতে নিচের বাটনে ক্লিক করুন:'
                  : 'Your WhatsApp order record is saved. Send the pre-filled message to our concierge below:'}
              </p>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 w-full py-3.5 bg-[#4A0D15] text-[#FAF5EE] text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#60141E] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Open WhatsApp Concierge
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => onTrackOrder(placedOrder.orderNumber, placedOrder.phone)}
              className="px-6 py-3 bg-[#4A0D15] text-[#FAF5EE] text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#60141E] transition-colors"
            >
              {t(language, 'trackOrder')}
            </button>
            <button
              type="button"
              onClick={onBackToShop}
              className="px-6 py-3 border border-[#4A0D15] text-[#4A0D15] text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#4A0D15] hover:text-[#FAF5EE] transition-colors"
            >
              {language === 'bn' ? 'শপিং চালিয়ে যান' : 'Continue Shopping'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5 text-[#33080E]">
        <h1 className="font-editorial text-3xl font-medium">{t(language, 'checkoutTitle')}</h1>
        <p className="text-sm text-[#5D413E]">{t(language, 'emptyBag')}</p>
        <button
          type="button"
          onClick={onBackToShop}
          className="px-7 py-3.5 bg-[#4A0D15] text-[#FAF5EE] text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#60141E] transition-colors"
        >
          {t(language, 'exploreCollection')}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-[#33080E]">
      <div className="border-b border-[#D8C9BA] pb-6 mb-10">
        <p className="text-[11px] tracking-[0.24em] uppercase text-[#4A0D15] font-semibold mb-1">
          ORZEN EXPRESS CHECKOUT
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#33080E]">
          {t(language, 'checkoutTitle')}
        </h1>
        <p className="text-xs text-[#5D413E] mt-2">{t(language, 'guestCheckoutNote')}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-8">
          <div className="border border-[#D8C9BA] p-6 sm:p-8 space-y-5 bg-[#FAF5EE]">
            <h2 className="text-xs tracking-[0.22em] uppercase font-semibold text-[#4A0D15]">
              1. {language === 'bn' ? 'ডেলিভারি তথ্য' : 'Delivery Details'}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1.5">{t(language, 'fullName')} *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#D8C9BA] bg-[#F5EFE8] text-sm focus:outline-none focus:border-[#4A0D15]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5">{t(language, 'phone')} *</label>
                <input
                  type="tel"
                  required
                  placeholder="017XXXXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#D8C9BA] bg-[#F5EFE8] text-sm focus:outline-none focus:border-[#4A0D15]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1.5">{t(language, 'district')} *</label>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#D8C9BA] bg-[#F5EFE8] text-sm focus:outline-none focus:border-[#4A0D15]"
                >
                  {BD_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5">{t(language, 'area')} *</label>
                <input
                  type="text"
                  required
                  placeholder="Banani / Dhanmondi / Agrabad..."
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#D8C9BA] bg-[#F5EFE8] text-sm focus:outline-none focus:border-[#4A0D15]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5">{t(language, 'fullAddress')} *</label>
              <textarea
                rows={2}
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#D8C9BA] bg-[#F5EFE8] text-sm focus:outline-none focus:border-[#4A0D15]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1.5">{t(language, 'emailOptional')}</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#D8C9BA] bg-[#F5EFE8] text-sm focus:outline-none focus:border-[#4A0D15]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5">{t(language, 'orderNotes')}</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#D8C9BA] bg-[#F5EFE8] text-sm focus:outline-none focus:border-[#4A0D15]"
                />
              </div>
            </div>
          </div>

          <div className="border border-[#D8C9BA] p-6 sm:p-8 space-y-5 bg-[#FAF5EE]">
            <h2 className="text-xs tracking-[0.22em] uppercase font-semibold text-[#4A0D15]">
              2. {t(language, 'paymentMethod')}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {websiteSettings.paymentConfig.codEnabled && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod('COD')}
                  className={`p-4 border text-left transition-colors ${
                    paymentMethod === 'COD'
                      ? 'border-[#4A0D15] bg-[#4A0D15] text-[#FAF5EE]'
                      : 'border-[#D8C9BA] bg-[#F5EFE8] hover:border-[#4A0D15]'
                  }`}
                >
                  <p className="text-xs tracking-[0.16em] uppercase font-semibold">COD</p>
                  <p className="text-[11px] opacity-85 mt-1">{t(language, 'cod')}</p>
                </button>
              )}
              {websiteSettings.paymentConfig.bkashEnabled && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod('bKash')}
                  className={`p-4 border text-left transition-colors ${
                    paymentMethod === 'bKash'
                      ? 'border-[#4A0D15] bg-[#4A0D15] text-[#FAF5EE]'
                      : 'border-[#D8C9BA] bg-[#F5EFE8] hover:border-[#4A0D15]'
                  }`}
                >
                  <p className="text-xs tracking-[0.16em] uppercase font-semibold">bKash</p>
                  <p className="text-[11px] opacity-85 mt-1">{websiteSettings.paymentConfig.bkashNumber}</p>
                </button>
              )}
              {websiteSettings.paymentConfig.nagadEnabled && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod('Nagad')}
                  className={`p-4 border text-left transition-colors ${
                    paymentMethod === 'Nagad'
                      ? 'border-[#4A0D15] bg-[#4A0D15] text-[#FAF5EE]'
                      : 'border-[#D8C9BA] bg-[#F5EFE8] hover:border-[#4A0D15]'
                  }`}
                >
                  <p className="text-xs tracking-[0.16em] uppercase font-semibold">Nagad</p>
                  <p className="text-[11px] opacity-85 mt-1">{websiteSettings.paymentConfig.nagadNumber}</p>
                </button>
              )}
            </div>

            {(paymentMethod === 'bKash' || paymentMethod === 'Nagad') && (
              <div className="bg-[#EAE0D4] border border-[#D8C9BA] p-5 space-y-4">
                <p className="text-xs text-[#5D413E] leading-relaxed">
                  {websiteSettings.paymentConfig.paymentInstructions}
                </p>
                <div className="text-xs font-semibold text-[#4A0D15]">
                  Merchant / Wallet ({paymentMethod}):{' '}
                  {paymentMethod === 'bKash'
                    ? websiteSettings.paymentConfig.bkashNumber
                    : websiteSettings.paymentConfig.nagadNumber}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Sender Number *
                    </label>
                    <input
                      type="tel"
                      placeholder="01XXXXXXXXX"
                      value={senderNumber}
                      onChange={(e) => setSenderNumber(e.target.value)}
                      className="w-full px-3 py-2 bg-[#FAF5EE] border border-[#D8C9BA] text-sm focus:outline-none focus:border-[#4A0D15]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      {paymentMethod} Transaction ID *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 9HG71X2KLP"
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                      className="w-full px-3 py-2 bg-[#FAF5EE] border border-[#D8C9BA] text-sm uppercase focus:outline-none focus:border-[#4A0D15]"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-[#7D6360] flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#4A0D15]" />
                  Payment status remains Verification Pending until confirmed by ORZEN / gateway webhook.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="border border-[#D8C9BA] bg-[#EAE0D4] p-6 sm:p-8 space-y-6 sticky top-28">
            <h2 className="text-xs tracking-[0.22em] uppercase font-semibold text-[#4A0D15]">
              {language === 'bn' ? 'অর্ডার সারাংশ' : 'Order Summary'}
            </h2>

            <div className="divide-y divide-[#D8C9BA] max-h-64 overflow-y-auto">
              {items.map((item) => (
                <div
                  key={`${item.productId}-${item.size}-${item.color}`}
                  className="py-3 flex items-center gap-3"
                >
                  <SmartImage
                    src={item.image}
                    alt={item.name}
                    className="w-14 h-16 object-cover border border-[#D8C9BA] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate text-[#33080E]">{item.name}</p>
                    <p className="text-[11px] text-[#7D6360]">
                      {item.size} · {item.color} × {item.quantity}
                    </p>
                  </div>
                  <p className="text-xs font-semibold tabular-nums text-[#4A0D15]">
                    {formatBDT(item.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-2 border-t border-[#D8C9BA]">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-[#7D6360] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon Code (e.g. ORZEN10)"
                    className="w-full pl-9 pr-3 py-2 bg-[#FAF5EE] border border-[#D8C9BA] text-xs uppercase focus:outline-none focus:border-[#4A0D15]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="px-4 py-2 border border-[#4A0D15] text-[#4A0D15] text-xs tracking-[0.16em] uppercase font-semibold hover:bg-[#4A0D15] hover:text-[#FAF5EE] transition-colors"
                >
                  Apply
                </button>
              </div>
              {couponMessage && <p className="text-xs text-[#4A0D15] font-medium">{couponMessage}</p>}
            </div>

            <div className="space-y-2.5 pt-3 border-t border-[#D8C9BA] text-sm tabular-nums">
              <div className="flex justify-between text-[#5D413E]">
                <span>{t(language, 'subtotal')}</span>
                <span>{formatBDT(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#4A0D15] font-medium">
                  <span>{t(language, 'discount')} ({appliedCoupon?.code})</span>
                  <span>-{formatBDT(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5D413E]">
                <span>
                  {t(language, 'deliveryCharge')} (
                  {district === 'Dhaka' ? t(language, 'insideDhaka') : t(language, 'outsideDhaka')})
                </span>
                <span>{deliveryCharge === 0 ? 'Free' : formatBDT(deliveryCharge)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#4A0D15] text-base font-semibold text-[#4A0D15]">
                <span>{t(language, 'total')}</span>
                <span>{formatBDT(total)}</span>
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs text-[#4A0D15] bg-[#FAF5EE] border border-[#4A0D15] p-3">
                {errorMsg}
              </p>
            )}

            <div className="space-y-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => submitOrder('web')}
                className="w-full py-4 bg-[#4A0D15] text-[#FAF5EE] text-xs tracking-[0.22em] uppercase font-semibold hover:bg-[#60141E] disabled:opacity-50 transition-colors"
              >
                {submitting ? 'Processing...' : t(language, 'placeOrder')}
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => submitOrder('whatsapp')}
                className="w-full py-3.5 border border-[#4A0D15] bg-[#FAF5EE] text-[#4A0D15] text-xs tracking-[0.18em] uppercase font-semibold hover:bg-[#4A0D15] hover:text-[#FAF5EE] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <MessageCircle className="w-4 h-4" />
                {t(language, 'orderViaWhatsapp')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
