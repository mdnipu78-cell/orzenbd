export type Language = 'en' | 'bn';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'COD' | 'bKash' | 'Nagad';

export type CourierPartnerId =
  | 'steadfast'
  | 'pathao'
  | 'redx'
  | 'sundarban'
  | 'sa-paribahan'
  | 'own-rider'
  | 'custom';

export type PaymentStatus =
  | 'Pending'
  | 'Verification Pending'
  | 'Paid'
  | 'Failed'
  | 'Refunded';

export type ProductStatus = 'active' | 'draft' | 'archived';

export type CategoryIconKey =
  | 'shirts'
  | 't-shirts'
  | 'polos'
  | 'pants'
  | 'jeans'
  | 'panjabi'
  | 'formal-shoes'
  | 'sneakers'
  | 'jackets'
  | 'hoodies'
  | 'watches'
  | 'wallets'
  | 'belts'
  | 'accessories';

export interface Product {
  id: string;
  name: string;
  nameBn?: string;
  slug: string;
  description: string;
  descriptionBn?: string;
  category: string;
  regularPrice: number;
  salePrice?: number;
  sku: string;
  status: ProductStatus;
  stock: number;
  sizes: string[];
  colors: string[];
  colorImages?: Record<string, string>;
  colorHexes?: Record<string, string>;
  images: string[];
  rating: number;
  reviewCount: number;
  salesCount: number;
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  isTrending?: boolean;
  isFeatured?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface Category {
  id: string;
  name: string;
  nameBn: string;
  slug: string;
  iconKey: CategoryIconKey;
  imageUrl?: string;
  description?: string;
  displayOrder: number;
  isActive: boolean;
}

export interface CartItem {
  productId: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  regularPrice: number;
  image: string;
  size: string;
  color: string;
  quantity: number;
  maxStock: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  sku: string;
  price: number;
  size: string;
  color: string;
  quantity: number;
  image?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  trackingKey: string;
  customerId?: string | null;
  customerName: string;
  phone: string;
  email?: string;
  district: string;
  area: string;
  address: string;
  notes?: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  deliveryCharge: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  transactionId?: string;
  senderNumber?: string;
  orderStatus: OrderStatus;
  orderChannel: 'web' | 'whatsapp';
  stockDeducted: boolean;
  courierCode?: CourierPartnerId | string;
  courierName?: string;
  courierTrackingId?: string;
  courierTrackingUrl?: string;
  courierDispatchedAt?: string;
  courierNote?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface OrderTrackingRecord {
  orderNumber: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  district: string;
  area?: string;
  total: number;
  deliveryCharge: number;
  discountAmount?: number;
  orderChannel: 'web' | 'whatsapp';
  courierCode?: CourierPartnerId | string;
  courierName?: string;
  courierTrackingId?: string;
  courierTrackingUrl?: string;
  courierDispatchedAt?: string;
  items: {
    name: string;
    size: string;
    color: string;
    quantity: number;
    price: number;
  }[];
  createdAt: string;
  updatedAt?: string;
}

export interface CustomerProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  district?: string;
  area?: string;
  address?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  productName: string;
  userId?: string | null;
  customerName: string;
  rating: number;
  comment: string;
  images?: string[];
  status: 'pending' | 'approved' | 'hidden';
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percent' | 'fixed';
  value: number;
  minOrderAmount: number;
  expiresAt?: string;
  isActive: boolean;
  description?: string;
}

export interface ShippingSettings {
  id: string;
  insideDhakaCharge: number;
  outsideDhakaCharge: number;
  freeShippingThreshold: number;
  estimatedDaysInside: string;
  estimatedDaysOutside: string;
  defaultCourier?: CourierPartnerId | string;
  enabledCouriers?: string[];
  updatedAt?: string;
}

export interface HeroBanner {
  id: string;
  eyebrow: string;
  eyebrowBn: string;
  title: string;
  titleBn: string;
  subtitle: string;
  subtitleBn: string;
  imageUrl: string;
  videoUrl?: string;
  primaryCtaText: string;
  secondaryCtaText: string;
  targetCategory?: string;
  isActive: boolean;
}

export interface PaymentGatewayConfig {
  codEnabled: boolean;
  bkashEnabled: boolean;
  bkashNumber: string;
  bkashMode: 'manual_verification' | 'merchant_api_sandbox' | 'merchant_api_live';
  nagadEnabled: boolean;
  nagadNumber: string;
  nagadMode: 'manual_verification' | 'merchant_api_sandbox' | 'merchant_api_live';
  paymentInstructions: string;
}

export interface SocialLinks {
  facebook?: string;
  instagram?: string;
  tiktok?: string;
  youtube?: string;
}

export interface SeoConfig {
  metaTitle?: string;
  metaDescription?: string;
  keywords?: string;
  googleSiteVerification?: string;
}

export interface TrackingConfig {
  metaPixelId?: string;
  googleAnalyticsId?: string;
}

export interface WebsiteSettings {
  id: string;
  brandName: string;
  tagline: string;
  logoUrl?: string;
  whatsappNumber: string;
  supportEmail: string;
  supportPhone: string;
  storeAddress: string;
  socialLinks?: SocialLinks;
  seoConfig?: SeoConfig;
  trackingConfig?: TrackingConfig;
  heroBanners: HeroBanner[];
  specialOffer: {
    enabled: boolean;
    badge: string;
    title: string;
    titleBn: string;
    subtitle: string;
    couponCode: string;
    imageUrl: string;
  };
  paymentConfig: PaymentGatewayConfig;
  deliveryPolicy: string;
  returnPolicy: string;
  updatedAt?: string;
}

export interface PaymentRecord {
  id: string;
  orderNumber: string;
  method: PaymentMethod;
  amount: number;
  status: 'Pending' | 'Verification Pending' | 'Verified' | 'Failed' | 'Refunded';
  transactionId?: string;
  senderNumber?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  displayName?: string;
  role: 'super_admin' | 'admin';
  createdAt: string;
}

export type AppView =
  | 'home'
  | 'shop'
  | 'product'
  | 'checkout'
  | 'track-order'
  | 'wishlist'
  | 'account'
  | 'philosophy'
  | 'journal'
  | 'admin';

export type AdminSection =
  | 'overview'
  | 'analytics'
  | 'products'
  | 'categories'
  | 'orders'
  | 'whatsapp-orders'
  | 'customers'
  | 'inventory'
  | 'coupons'
  | 'payments'
  | 'shipping'
  | 'reviews'
  | 'banners'
  | 'website'
  | 'blog'
  | 'security';

export type BlogCategory =
  | 'Lookbook Film'
  | 'Style Guide'
  | 'Fabric & Craft'
  | 'Campaign';

export type BlogPostStatus = 'published' | 'draft';

export interface BlogPost {
  id: string;
  title: string;
  titleBn?: string;
  slug: string;
  excerpt: string;
  excerptBn?: string;
  content: string;
  contentBn?: string;
  category: BlogCategory;
  coverImageUrl?: string;
  videoUrl?: string;
  status: BlogPostStatus;
  featured?: boolean;
  authorName: string;
  publishedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface LookbookPiece {
  id: string;
  productSlug: string;
  category: string;
  categoryLabel: string;
  name: string;
  nameBn: string;
  price: number;
  regularPrice: number;
  sku: string;
  color: string;
  sizes: string[];
  imageUrl: string;
  objectPosition: string;
  hotspot: {
    x: number;
    y: number;
    focusOrigin: string;
    zoomScale: number;
  };
}

export interface LookbookOutfit {
  id: string;
  title: string;
  titleBn: string;
  watermarkWord: string;
  imageUrl: string;
  pieces: LookbookPiece[];
}

