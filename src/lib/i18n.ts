import { Language } from '../types/store';

export function formatBDT(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `৳${safe.toLocaleString('en-US')}`;
}

export function isValidBdPhone(phone: string): boolean {
  const normalized = phone.replace(/[\s\-()]/g, '').replace(/^\+?88/, '');
  return /^01[3-9]\d{8}$/.test(normalized);
}

export function normalizeBdPhone(phone: string): string {
  const normalized = phone.replace(/[\s\-()]/g, '').replace(/^\+?88/, '');
  return normalized;
}

export function buildTrackingKey(orderNumber: string, phone: string): string {
  const cleanOrder = orderNumber.trim().toUpperCase();
  const digits = phone.replace(/\D/g, '');
  const last4 = digits.slice(-4);
  return `${cleanOrder}_${last4}`;
}

export const BD_DISTRICTS: string[] = [
  'Dhaka',
  'Chattogram',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Barishal',
  'Rangpur',
  'Mymensingh',
  'Gazipur',
  'Narayanganj',
  'Cumilla',
  'Bogura',
  'Cox\'s Bazar',
  'Jashore',
  'Savar',
  'Tangail',
  'Narsingdi',
  'Feni',
  'Noakhali',
  'Kushtia',
  'Dinajpur',
  'Pabna',
  'Sirajganj',
  'Faridpur',
  'Brahmanbaria',
];

const DICT = {
  en: {
    tagline: 'THE ART OF STYLE',
    home: 'Home',
    shop: 'Collection',
    categories: 'Categories',
    trackOrder: 'Track Order',
    philosophy: 'Philosophy',
    journal: 'Journal',
    admin: 'Admin',
    searchPlaceholder: 'Search shirts, panjabi, jackets, SKU...',
    shopNow: 'Shop Now',
    exploreCollection: 'Explore Collection',
    shopByCategory: 'Shop by Category',
    newArrivals: 'New Arrivals',
    bestSellers: 'Best Sellers',
    trendingNow: 'Trending Products',
    featuredCollections: 'Featured Collections',
    specialOffers: 'Special Atelier Offers',
    ourPhilosophy: 'Brand Story & Philosophy',
    customerReviews: 'Client Perspectives',
    newsletterTitle: 'The ORZEN Dispatch',
    newsletterSubtitle: 'Private collection previews, monochrome tailoring releases, and Dhaka showroom invitations.',
    subscribe: 'Join',
    addToCart: 'Add to Cart',
    buyNow: 'Buy Now',
    orderViaWhatsapp: 'Order via WhatsApp',
    wishlist: 'Wishlist',
    inStock: 'In Stock',
    outOfStock: 'Sold Out',
    relatedProducts: 'Related Pieces',
    recentlyViewed: 'Recently Viewed',
    checkoutTitle: 'Checkout',
    guestCheckoutNote: 'Complete your order instantly as a guest or sign in to save order history.',
    fullName: 'Full Name',
    phone: 'Phone Number (Bangladesh)',
    emailOptional: 'Email Address (Optional)',
    district: 'District',
    area: 'Area / Thana',
    fullAddress: 'Full Street / House / Road Address',
    orderNotes: 'Order / Tailoring Notes (Optional)',
    paymentMethod: 'Payment Method',
    cod: 'Cash on Delivery',
    bkash: 'bKash',
    nagad: 'Nagad',
    placeOrder: 'Confirm Order',
    subtotal: 'Subtotal',
    discount: 'Coupon Discount',
    deliveryCharge: 'Delivery Charge',
    total: 'Total Payable',
    insideDhaka: 'Inside Dhaka',
    outsideDhaka: 'Outside Dhaka',
    emptyBag: 'Your ORZEN shopping bag is empty.',
    trackTitle: 'Track Your Order',
    trackSubtitle: 'Enter your Order ID and the phone number used during checkout.',
  },
  bn: {
    tagline: 'দ্য আর্ট অব স্টাইল',
    home: 'হোম',
    shop: 'কালেকশন',
    categories: 'ক্যাটাগরি',
    trackOrder: 'অর্ডার ট্র্যাক',
    philosophy: 'আমাদের গল্প',
    journal: 'জার্নাল ও ভিডিও',
    admin: 'অ্যাডমিন',
    searchPlaceholder: 'শার্ট, পাঞ্জাবি, জ্যাকেট বা SKU খুঁজুন...',
    shopNow: 'এখনই কিনুন',
    exploreCollection: 'কালেকশন দেখুন',
    shopByCategory: 'ক্যাটাগরি অনুযায়ী কিনুন',
    newArrivals: 'নতুন কালেকশন',
    bestSellers: 'সেরা বিক্রিত',
    trendingNow: 'ট্রেন্ডিং প্রোডাক্ট',
    featuredCollections: 'ফিচার্ড কালেকশন',
    specialOffers: 'বিশেষ অফার',
    ourPhilosophy: 'ব্র্যান্ডের গল্প ও দর্শন',
    customerReviews: 'ক্রেতাদের অভিজ্ঞতা',
    newsletterTitle: 'ORZEN নিউজলেটার',
    newsletterSubtitle: 'নতুন কালেকশন, এক্সক্লুসিভ রিলিজ এবং বিশেষ অফারের আপডেট সবার আগে পান।',
    subscribe: 'সাবস্ক্রাইব',
    addToCart: 'ব্যাগে যোগ করুন',
    buyNow: 'সরাসরি কিনুন',
    orderViaWhatsapp: 'হোয়াটসঅ্যাপে অর্ডার করুন',
    wishlist: 'পছন্দের তালিকা',
    inStock: 'স্টকে আছে',
    outOfStock: 'স্টক শেষ',
    relatedProducts: 'সম্পর্কিত প্রোডাক্ট',
    recentlyViewed: 'সম্প্রতি দেখা হয়েছে',
    checkoutTitle: 'চেকআউট',
    guestCheckoutNote: 'অ্যাকাউন্ট ছাড়াই গেস্ট হিসেবে দ্রুত অর্ডার করুন অথবা লগইন করুন।',
    fullName: 'পূর্ণ নাম',
    phone: 'মোবাইল নম্বর (বাংলাদেশ)',
    emailOptional: 'ইমেইল (ঐচ্ছিক)',
    district: 'জেলা',
    area: 'এলাকা / থানা',
    fullAddress: 'বিস্তারিত ঠিকানা (বাসা, রোড, ব্লক)',
    orderNotes: 'অতিরিক্ত নির্দেশনা (ঐচ্ছিক)',
    paymentMethod: 'পেমেন্ট মাধ্যম',
    cod: 'ক্যাশ অন ডেলিভারি',
    bkash: 'বিকাশ',
    nagad: 'নগদ',
    placeOrder: 'অর্ডার নিশ্চিত করুন',
    subtotal: 'উপমোট',
    discount: 'কুপন ছাড়',
    deliveryCharge: 'ডেলিভারি চার্জ',
    total: 'সর্বমোট',
    insideDhaka: 'ঢাকার ভেতরে',
    outsideDhaka: 'ঢাকার বাইরে',
    emptyBag: 'আপনার শপিং ব্যাগটি বর্তমানে খালি।',
    trackTitle: 'আপনার অর্ডার ট্র্যাক করুন',
    trackSubtitle: 'অর্ডার আইডি এবং অর্ডারের সময় ব্যবহৃত মোবাইল নম্বর দিন।',
  },
} as const;

export function t(lang: Language, key: keyof typeof DICT.en): string {
  return DICT[lang]?.[key] || DICT.en[key];
}
