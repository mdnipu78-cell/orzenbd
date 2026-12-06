import { CourierPartnerId, Order } from '../types/store';

export interface CourierPartnerInfo {
  id: CourierPartnerId;
  name: string;
  nameBn: string;
  portalUrl?: string;
  trackingHint: string;
  buildTrackingUrl?: (trackingId: string) => string;
}

export const COURIER_PARTNERS: CourierPartnerInfo[] = [
  {
    id: 'steadfast',
    name: 'Steadfast Courier',
    nameBn: 'স্টেডফাস্ট কুরিয়ার',
    portalUrl: 'https://portal.steadfast.com.bd',
    trackingHint: 'Steadfast Consignment / Tracking Code (e.g. 15BA24C)',
    buildTrackingUrl: (cn: string) =>
      cn.trim() ? `https://steadfast.com.bd/t/${encodeURIComponent(cn.trim())}` : 'https://steadfast.com.bd/',
  },
  {
    id: 'pathao',
    name: 'Pathao Courier',
    nameBn: 'পাঠাও কুরিয়ার',
    portalUrl: 'https://merchant.pathao.com',
    trackingHint: 'Pathao Consignment ID (e.g. DT250312XXXXXX)',
    buildTrackingUrl: (cn: string) =>
      cn.trim()
        ? `https://merchant.pathao.com/tracking?consignment_id=${encodeURIComponent(cn.trim())}`
        : 'https://merchant.pathao.com/tracking',
  },
  {
    id: 'redx',
    name: 'RedX Courier',
    nameBn: 'রেডএক্স (RedX)',
    portalUrl: 'https://redx.com.bd/merchant/',
    trackingHint: 'RedX Tracking ID (e.g. 24A1B2C3D)',
    buildTrackingUrl: (cn: string) =>
      cn.trim()
        ? `https://redx.com.bd/track-global-parcel/?trackingId=${encodeURIComponent(cn.trim())}`
        : 'https://redx.com.bd/track-global-parcel/',
  },
  {
    id: 'sundarban',
    name: 'Sundarban Courier',
    nameBn: 'সুন্দরবন কুরিয়ার',
    portalUrl: 'https://tracking.sundarbancourierltd.com/',
    trackingHint: 'CN / Receipt Number',
    buildTrackingUrl: () => 'https://tracking.sundarbancourierltd.com/',
  },
  {
    id: 'sa-paribahan',
    name: 'SA Paribahan',
    nameBn: 'এসএ পরিবহন',
    portalUrl: 'https://www.saparibahan.com',
    trackingHint: 'Booking Slip / CN Number',
    buildTrackingUrl: () => 'https://www.saparibahan.com',
  },
  {
    id: 'own-rider',
    name: 'ORZEN Own Rider (Dhaka)',
    nameBn: 'নিজস্ব ডেলিভারি রাইডার',
    trackingHint: 'Rider Name or Phone / Dispatch Code',
  },
  {
    id: 'custom',
    name: 'Other Courier',
    nameBn: 'অন্যান্য কুরিয়ার',
    trackingHint: 'Consignment / Tracking ID',
  },
];

export const getCourierPartner = (id?: string): CourierPartnerInfo | undefined =>
  COURIER_PARTNERS.find((c) => c.id === id);

export const normalizeCourierPhone = (phone: string): string => {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('880') && digits.length >= 13) return `0${digits.slice(3)}`;
  if (digits.startsWith('1') && digits.length === 10) return `0${digits}`;
  return digits || phone;
};

export const resolveCourierTrackingUrl = (
  courierCode?: string,
  trackingId?: string,
  customUrl?: string
): string => {
  const trimmedCustom = (customUrl || '').trim();
  if (trimmedCustom && /^https?:\/\//i.test(trimmedCustom)) {
    return trimmedCustom;
  }
  const partner = getCourierPartner(courierCode);
  if (partner?.buildTrackingUrl && (trackingId || '').trim()) {
    return partner.buildTrackingUrl(trackingId || '');
  }
  return '';
};

export const buildCourierBookingCopyText = (order: Order): string => {
  const codAmount = order.paymentStatus === 'Paid' ? 0 : Math.max(0, Math.round(order.total || 0));
  const itemSummary = order.items
    .map((it) => `${it.name} (${it.size}${it.color ? ` / ${it.color}` : ''}) x${it.quantity}`)
    .join(', ');
  const fullAddress = [order.address, order.area, order.district].filter(Boolean).join(', ');
  const lines = [
    `Name: ${order.customerName}`,
    `Phone: ${normalizeCourierPhone(order.phone)}`,
    `Address: ${fullAddress}`,
    `District / Area: ${order.district}${order.area ? ` — ${order.area}` : ''}`,
    `COD Amount: ${codAmount} BDT${order.paymentStatus === 'Paid' ? ' (Already Paid — Collect 0)' : ''}`,
    `Invoice / Order ID: ${order.orderNumber}`,
    `Parcel Items: ${itemSummary}`,
  ];
  if (order.notes) {
    lines.push(`Delivery Note: ${order.notes}`);
  }
  return lines.join('\n');
};

export const buildCustomerCourierWhatsAppUrl = (
  order: Order,
  courierName: string,
  trackingId: string,
  trackingUrl?: string
): string => {
  const cleanPhone = order.phone.replace(/\D/g, '').replace(/^88/, '');
  const codLabel =
    order.paymentStatus === 'Paid'
      ? 'Paid (ডেলিভারি সময় কোনো টাকা লাগবে না)'
      : `COD ৳${Math.round(order.total || 0).toLocaleString('en-BD')}`;
  const lines = [
    `আসসালামু আলাইকুম ${order.customerName},`,
    `ORZEN থেকে আপনার অর্ডার (${order.orderNumber}) কুরিয়ারে হ্যান্ডওভার করা হয়েছে।`,
    `কুরিয়ার: ${courierName}`,
    trackingId ? `ট্র্যাকিং / CN নম্বর: ${trackingId}` : '',
    `পেমেন্ট: ${codLabel}`,
    trackingUrl ? `লাইভ ট্র্যাক করুন: ${trackingUrl}` : '',
    `যেকোনো প্রয়োজনে আমাদের মেসেজ করুন। ধন্যবাদ — ORZEN`,
  ].filter(Boolean);
  return `https://wa.me/88${cleanPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
};
