import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  applyPageSeo,
  initCustomerTrackers,
  trackAddToCartEvent,
  trackPageView,
  trackViewProduct,
} from './lib/analytics';
import { auth, db, PRIMARY_ADMIN_EMAIL } from './lib/firebase';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_SHIPPING_SETTINGS,
  DEFAULT_WEBSITE_SETTINGS,
  STARTER_BLOG_SEED,
  STARTER_CATALOG_SEED,
  STARTER_COUPONS_SEED,
} from './data/defaults';
import {
  AdminSection,
  AdminUserRecord,
  AppView,
  BlogPost,
  CartItem,
  Category,
  Coupon,
  CustomerProfile,
  Language,
  Order,
  PaymentRecord,
  Product,
  ProductReview,
  ShippingSettings,
  WebsiteSettings,
} from './types/store';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { CartDrawer } from './components/CartDrawer';

const ShopView = lazy(() => import('./components/ShopView').then((m) => ({ default: m.ShopView })));
const ProductDetailView = lazy(() =>
  import('./components/ProductDetailView').then((m) => ({ default: m.ProductDetailView }))
);
const CheckoutView = lazy(() =>
  import('./components/CheckoutView').then((m) => ({ default: m.CheckoutView }))
);
const OrderTrackingView = lazy(() =>
  import('./components/OrderTrackingView').then((m) => ({ default: m.OrderTrackingView }))
);
const WishlistView = lazy(() =>
  import('./components/WishlistView').then((m) => ({ default: m.WishlistView }))
);
const AccountView = lazy(() =>
  import('./components/AccountView').then((m) => ({ default: m.AccountView }))
);
const StoryView = lazy(() => import('./components/StoryView').then((m) => ({ default: m.StoryView })));
const JournalView = lazy(() =>
  import('./components/JournalView').then((m) => ({ default: m.JournalView }))
);
const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);

const STORAGE_CART_KEY = 'orzen_cart_v2';
const STORAGE_WISHLIST_KEY = 'orzen_wishlist_v2';
const STORAGE_RECENT_KEY = 'orzen_recent_v2';

type AdminRouteTarget = 'login' | AdminSection;

const PATH_TO_ADMIN_TARGET: Record<string, AdminRouteTarget> = {
  '/admin': 'overview',
  '/admin/login': 'login',
  '/admin/dashboard': 'overview',
  '/admin/reports': 'analytics',
  '/admin/analytics': 'analytics',
  '/admin/products': 'products',
  '/admin/categories': 'categories',
  '/admin/orders': 'orders',
  '/admin/whatsapp-orders': 'whatsapp-orders',
  '/admin/customers': 'customers',
  '/admin/inventory': 'inventory',
  '/admin/coupons': 'coupons',
  '/admin/payments': 'payments',
  '/admin/shipping': 'shipping',
  '/admin/reviews': 'reviews',
  '/admin/banners': 'banners',
  '/admin/settings': 'website',
  '/admin/website': 'website',
  '/admin/blog': 'blog',
  '/admin/security': 'security',
};

const ADMIN_SECTION_TO_PATH: Record<AdminSection, string> = {
  overview: '/admin/dashboard',
  analytics: '/admin/reports',
  products: '/admin/products',
  categories: '/admin/categories',
  orders: '/admin/orders',
  'whatsapp-orders': '/admin/whatsapp-orders',
  customers: '/admin/customers',
  inventory: '/admin/inventory',
  coupons: '/admin/coupons',
  payments: '/admin/payments',
  shipping: '/admin/shipping',
  reviews: '/admin/reviews',
  banners: '/admin/banners',
  website: '/admin/settings',
  blog: '/admin/blog',
  security: '/admin/security',
};

function resolveRouteFromLocation(): {
  view: AppView;
  category?: string;
  productSlug?: string;
  adminTarget?: AdminRouteTarget;
} {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);
  if (path === '/shop') {
    return { view: 'shop', category: params.get('category') || 'All' };
  }
  if (path.startsWith('/product/')) {
    return { view: 'product', productSlug: path.replace('/product/', '') };
  }
  if (path === '/checkout') return { view: 'checkout' };
  if (path === '/track-order') return { view: 'track-order' };
  if (path === '/wishlist') return { view: 'wishlist' };
  if (path === '/account') return { view: 'account' };
  if (path === '/philosophy') return { view: 'philosophy' };
  if (path === '/journal') return { view: 'journal' };
  if (path === '/admin' || path.startsWith('/admin/')) {
    return { view: 'admin', adminTarget: PATH_TO_ADMIN_TARGET[path] || 'overview' };
  }
  return { view: 'home' };
}

export default function App() {
  const initialRoute = resolveRouteFromLocation();

  const [language, setLanguage] = useState<Language>('en');
  const [currentView, setCurrentView] = useState<AppView>(initialRoute.view);
  const [adminTarget, setAdminTarget] = useState<AdminRouteTarget>(
    initialRoute.adminTarget || 'overview'
  );
  const [selectedCategory, setSelectedCategory] = useState<string>(initialRoute.category || 'All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProductSlug, setActiveProductSlug] = useState<string | undefined>(
    initialRoute.productSlug
  );
  const [activeProductInitialColor, setActiveProductInitialColor] = useState<string | undefined>(
    undefined
  );

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(null);

  const [hasFirestoreProducts, setHasFirestoreProducts] = useState(true);
  const [products, setProducts] = useState<Product[]>(() =>
    STARTER_CATALOG_SEED.map((p, idx) => ({
      id: `preview-${idx + 1}`,
      ...p,
    }))
  );
  const [hasFirestoreBlogPosts, setHasFirestoreBlogPosts] = useState(false);
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>(() =>
    STARTER_BLOG_SEED.map((b, idx) => ({
      id: `starter-blog-${idx + 1}`,
      ...b,
    }))
  );
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>(
    STARTER_COUPONS_SEED.map((c) => ({ id: c.code, ...c }))
  );
  const [shippingSettings, setShippingSettings] = useState<ShippingSettings>(
    DEFAULT_SHIPPING_SETTINGS
  );
  const [websiteSettings, setWebsiteSettings] = useState<WebsiteSettings>(
    DEFAULT_WEBSITE_SETTINGS
  );
  const [needsSitePlaceholderSync, setNeedsSitePlaceholderSync] = useState(false);

  // Admin collections
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [paymentRecords, setPaymentRecords] = useState<PaymentRecord[]>([]);
  const [adminRecords, setAdminRecords] = useState<AdminUserRecord[]>([]);

  // Cart, Wishlist & Recently Viewed
  const [bagOpen, setBagOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CART_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_WISHLIST_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_RECENT_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [trackPrefill, setTrackPrefill] = useState<{
    orderNumber: string;
    phone: string;
  }>({ orderNumber: '', phone: '' });

  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const navigate = useCallback(
    (
      view: AppView,
      category?: string,
      productSlug?: string,
      nextAdminTarget?: AdminRouteTarget
    ) => {
      setCurrentView(view);
      if (category !== undefined) {
        setSelectedCategory(category);
      }
      if (productSlug !== undefined) {
        setActiveProductSlug(productSlug);
      }
      let nextUrl = '/';
      if (view === 'admin') {
        const target = nextAdminTarget || 'overview';
        setAdminTarget(target);
        nextUrl = target === 'login' ? '/admin/login' : ADMIN_SECTION_TO_PATH[target];
      } else if (view === 'shop') {
        nextUrl =
          category && category !== 'All'
            ? `/shop?category=${encodeURIComponent(category)}`
            : '/shop';
      } else if (view === 'product' && productSlug) {
        nextUrl = `/product/${encodeURIComponent(productSlug)}`;
      } else if (view !== 'home') {
        nextUrl = `/${view}`;
      }
      if (window.location.pathname + window.location.search !== nextUrl) {
        window.history.pushState({}, '', nextUrl);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  useEffect(() => {
    const onPop = () => {
      const resolved = resolveRouteFromLocation();
      setCurrentView(resolved.view);
      if (resolved.adminTarget) setAdminTarget(resolved.adminTarget);
      if (resolved.category) setSelectedCategory(resolved.category);
      if (resolved.productSlug) setActiveProductSlug(resolved.productSlug);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Strict single-domain admin route guard & automatic redirects
  useEffect(() => {
    if (!authReady || currentView !== 'admin') return;
    if ((!user || !isAdmin) && adminTarget !== 'login') {
      setAdminTarget('login');
      window.history.replaceState({}, '', '/admin/login');
    } else if (user && isAdmin && adminTarget === 'login') {
      setAdminTarget('overview');
      window.history.replaceState({}, '', '/admin/dashboard');
    }
  }, [authReady, currentView, user, isAdmin, adminTarget]);

  const loadPublicStoreData = useCallback(async () => {
    try {
      const [prodSnap, catSnap, coupSnap, shipSnap, siteSnap, revSnap, blogSnap] = await Promise.all([
        getDocs(collection(db, 'products')),
        getDocs(collection(db, 'categories')),
        getDocs(collection(db, 'coupons')),
        getDoc(doc(db, 'shippingSettings', 'main')),
        getDoc(doc(db, 'websiteSettings', 'main')),
        getDocs(query(collection(db, 'reviews'), where('status', '==', 'approved'))),
        getDocs(query(collection(db, 'blogPosts'), where('status', '==', 'published'))).catch(() => null),
      ]);

      if (prodSnap.empty) {
        setHasFirestoreProducts(false);
        setProducts(
          STARTER_CATALOG_SEED.map((p, idx) => ({
            id: `preview-${idx + 1}`,
            ...p,
          }))
        );
      } else {
        setHasFirestoreProducts(true);
        setProducts(
          prodSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }))
        );
      }

      if (!catSnap.empty) {
        setCategories(
          catSnap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }))
            .sort((a, b) => a.displayOrder - b.displayOrder)
        );
      }

      if (!coupSnap.empty) {
        setCoupons(
          coupSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Coupon, 'id'>) }))
        );
      }

      if (shipSnap.exists()) {
        setShippingSettings({ id: shipSnap.id, ...(shipSnap.data() as Omit<ShippingSettings, 'id'>) });
      }

      if (siteSnap.exists()) {
        const storedSite = siteSnap.data() as Omit<WebsiteSettings, 'id'>;
        const hasLegacyLogoOverride = Boolean(
          storedSite.logoUrl &&
            (storedSite.logoUrl.startsWith('data:image/webp;base64,UklGRugf') ||
              (storedSite.logoUrl.startsWith('data:image/') &&
                (!storedSite.updatedAt || storedSite.updatedAt < '2026-12-11T00:00:00')))
        );
        const hasLegacyPlaceholders =
          hasLegacyLogoOverride ||
          !storedSite.whatsappNumber ||
          storedSite.whatsappNumber === '8801700000000' ||
          !storedSite.supportPhone ||
          storedSite.supportPhone === '+880 1700-000000' ||
          storedSite.storeAddress === 'House 42, Road 11, Banani, Dhaka 1213, Bangladesh' ||
          !storedSite.paymentConfig?.bkashNumber ||
          storedSite.paymentConfig.bkashNumber === '01700-000000' ||
          !storedSite.paymentConfig?.nagadNumber ||
          storedSite.paymentConfig.nagadNumber === '01700-000000';

        const normalizedSite: WebsiteSettings = {
          ...DEFAULT_WEBSITE_SETTINGS,
          ...storedSite,
          id: siteSnap.id,
          logoUrl: hasLegacyLogoOverride ? '' : storedSite.logoUrl || '',
          whatsappNumber:
            !storedSite.whatsappNumber || storedSite.whatsappNumber === '8801700000000'
              ? DEFAULT_WEBSITE_SETTINGS.whatsappNumber
              : storedSite.whatsappNumber,
          supportPhone:
            !storedSite.supportPhone || storedSite.supportPhone === '+880 1700-000000'
              ? DEFAULT_WEBSITE_SETTINGS.supportPhone
              : storedSite.supportPhone,
          storeAddress:
            storedSite.storeAddress === 'House 42, Road 11, Banani, Dhaka 1213, Bangladesh'
              ? DEFAULT_WEBSITE_SETTINGS.storeAddress
              : storedSite.storeAddress ?? DEFAULT_WEBSITE_SETTINGS.storeAddress,
          socialLinks: {
            ...DEFAULT_WEBSITE_SETTINGS.socialLinks,
            ...(storedSite.socialLinks || {}),
          },
          seoConfig: {
            ...DEFAULT_WEBSITE_SETTINGS.seoConfig,
            ...(storedSite.seoConfig || {}),
          },
          trackingConfig: {
            ...DEFAULT_WEBSITE_SETTINGS.trackingConfig,
            ...(storedSite.trackingConfig || {}),
          },
          paymentConfig: {
            ...DEFAULT_WEBSITE_SETTINGS.paymentConfig,
            ...(storedSite.paymentConfig || {}),
            bkashNumber:
              !storedSite.paymentConfig?.bkashNumber ||
              storedSite.paymentConfig.bkashNumber === '01700-000000'
                ? DEFAULT_WEBSITE_SETTINGS.paymentConfig.bkashNumber
                : storedSite.paymentConfig.bkashNumber,
            nagadNumber:
              !storedSite.paymentConfig?.nagadNumber ||
              storedSite.paymentConfig.nagadNumber === '01700-000000'
                ? DEFAULT_WEBSITE_SETTINGS.paymentConfig.nagadNumber
                : storedSite.paymentConfig.nagadNumber,
          },
        };
        setWebsiteSettings(normalizedSite);
        setNeedsSitePlaceholderSync(hasLegacyPlaceholders);
      }

      setReviews(
        revSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProductReview, 'id'>) }))
      );

      if (blogSnap && !blogSnap.empty) {
        setHasFirestoreBlogPosts(true);
        setBlogPosts(
          blogSnap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<BlogPost, 'id'>) }))
            .sort((a, b) =>
              (b.publishedAt || b.createdAt || '').localeCompare(a.publishedAt || a.createdAt || '')
            )
        );
      } else {
        setHasFirestoreBlogPosts(false);
        setBlogPosts(
          STARTER_BLOG_SEED.map((b, idx) => ({
            id: `starter-blog-${idx + 1}`,
            ...b,
          }))
        );
      }
    } catch (err) {
      console.error('Public data fetch error:', err);
    }
  }, []);

  const loadAdminData = useCallback(async () => {
    try {
      const [ordSnap, custSnap, revSnap, paySnap, admSnap, blogSnap] = await Promise.all([
        getDocs(collection(db, 'orders')),
        getDocs(collection(db, 'customers')),
        getDocs(collection(db, 'reviews')),
        getDocs(collection(db, 'paymentRecords')),
        getDocs(collection(db, 'admins')),
        getDocs(collection(db, 'blogPosts')).catch(() => null),
      ]);

      setOrders(
        ordSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))
          .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      );
      setCustomers(custSnap.docs.map((d) => d.data() as CustomerProfile));
      setReviews(
        revSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<ProductReview, 'id'>) }))
          .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      );
      setPaymentRecords(
        paySnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) }))
          .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      );
      setAdminRecords(
        admSnap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<AdminUserRecord, 'uid'>) }))
      );

      if (blogSnap && !blogSnap.empty) {
        setHasFirestoreBlogPosts(true);
        setBlogPosts(
          blogSnap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<BlogPost, 'id'>) }))
            .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        );
      }
    } catch (err) {
      console.error('Admin data fetch error:', err);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin || !needsSitePlaceholderSync) return;
    setNeedsSitePlaceholderSync(false);
    setDoc(
      doc(db, 'websiteSettings', 'main'),
      {
        ...websiteSettings,
        id: 'main',
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    ).catch(() => {});
  }, [isAdmin, needsSitePlaceholderSync, websiteSettings]);

  useEffect(() => {
    loadPublicStoreData();
  }, [loadPublicStoreData]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (!u) {
        setIsAdmin(false);
        setCustomerProfile(null);
        setOrders([]);
        setCustomers([]);
        setPaymentRecords([]);
        setAdminRecords([]);
        setAuthReady(true);
        return;
      }

      const isPrimary = Boolean(
        u.emailVerified && u.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase()
      );
      let adminFlag = isPrimary;

      if (!adminFlag) {
        try {
          const admDoc = await getDoc(doc(db, 'admins', u.uid));
          adminFlag = admDoc.exists();
        } catch {
          adminFlag = false;
        }
      }
      setIsAdmin(adminFlag);
      if (!adminFlag) {
        setOrders([]);
        setCustomers([]);
        setPaymentRecords([]);
        setAdminRecords([]);
      }
      setAuthReady(true);

      try {
        const [profSnap, cartSnap, wishSnap] = await Promise.all([
          getDoc(doc(db, 'customers', u.uid)),
          getDoc(doc(db, 'carts', u.uid)),
          getDoc(doc(db, 'wishlist', u.uid)),
        ]);
        if (profSnap.exists()) {
          setCustomerProfile(profSnap.data() as CustomerProfile);
        }
        if (cartSnap.exists() && Array.isArray(cartSnap.data().items)) {
          setCart(cartSnap.data().items);
        }
        if (wishSnap.exists() && Array.isArray(wishSnap.data().productIds)) {
          setWishlistIds(wishSnap.data().productIds);
        }
      } catch (err) {
        console.error('User sync error:', err);
      }

      if (adminFlag) {
        loadAdminData();
      }
    });
    return () => unsub();
  }, [loadAdminData]);

  useEffect(() => {
    localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
    if (user) {
      setDoc(
        doc(db, 'carts', user.uid),
        { items: cart, updatedAt: new Date().toISOString() },
        { merge: true }
      ).catch(() => {});
    }
  }, [cart, user]);

  useEffect(() => {
    localStorage.setItem(STORAGE_WISHLIST_KEY, JSON.stringify(wishlistIds));
    if (user) {
      setDoc(
        doc(db, 'wishlist', user.uid),
        { productIds: wishlistIds, updatedAt: new Date().toISOString() },
        { merge: true }
      ).catch(() => {});
    }
  }, [wishlistIds, user]);

  const handleSelectProduct = (product: Product, initialColor?: string) => {
    setActiveProductInitialColor(initialColor);
    trackViewProduct(product);
    setRecentlyViewedIds((prev) => {
      const next = [product.id, ...prev.filter((id) => id !== product.id)].slice(0, 8);
      localStorage.setItem(STORAGE_RECENT_KEY, JSON.stringify(next));
      return next;
    });
    navigate('product', undefined, product.slug);
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const handleAddToCart = (
    product: Product,
    size?: string,
    color?: string,
    quantity = 1,
    openBag = true
  ) => {
    const chosenSize = size || product.sizes?.[0] || 'Standard';
    const chosenColor = color || product.colors?.[0] || 'Obsidian Black';
    const unitPrice =
      product.salePrice && product.salePrice > 0 && product.salePrice < product.regularPrice
        ? product.salePrice
        : product.regularPrice;

    setCart((prev) => {
      const idx = prev.findIndex(
        (i) =>
          i.productId === product.id &&
          i.size === chosenSize &&
          i.color === chosenColor
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(product.stock || 99, next[idx].quantity + quantity),
        };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          slug: product.slug,
          sku: product.sku,
          price: unitPrice,
          regularPrice: product.regularPrice,
          image: (chosenColor && product.colorImages?.[chosenColor]) || product.images?.[0] || '',
          size: chosenSize,
          color: chosenColor,
          quantity,
          maxStock: product.stock,
        },
      ];
    });
    if (openBag) setBagOpen(true);
    trackAddToCartEvent(product, quantity, `${chosenSize} / ${chosenColor}`);
    showToast(
      language === 'bn' ? `${product.name} ব্যাগে যোগ হয়েছে` : `${product.name} added to bag`
    );
  };

  const handleAddFullLook = (
    items: { product: Product; size: string; color: string }[]
  ) => {
    items.forEach(({ product, size, color }) => {
      handleAddToCart(product, size, color, 1, false);
    });
    setBagOpen(true);
    showToast(
      language === 'bn'
        ? `সম্পূর্ণ লুক (${items.length}টি পোশাক) ব্যাগে যোগ হয়েছে`
        : `Full look (${items.length} pieces) added to bag`
    );
  };

  const handleBuyNow = (
    product: Product,
    size: string,
    color: string,
    quantity: number
  ) => {
    handleAddToCart(product, size, color, quantity);
    setBagOpen(false);
    navigate('checkout');
  };

  const handleWhatsAppDirectOrder = (
    product: Product,
    size: string,
    color: string,
    quantity: number
  ) => {
    handleAddToCart(product, size, color, quantity);
    setBagOpen(false);
    navigate('checkout');
    showToast(
      language === 'bn'
        ? 'ঠিকানা দিয়ে "হোয়াটসঅ্যাপে অর্ডার করুন" বাটনে ক্লিক করুন।'
        : 'Enter delivery details and click "Order via WhatsApp" to save & send.'
    );
  };

  const activeProduct =
    products.find((p) => p.slug === activeProductSlug) || products[0];

  useEffect(() => {
    if (currentView === 'admin') return;
    initCustomerTrackers(websiteSettings.trackingConfig);
  }, [currentView, websiteSettings.trackingConfig]);

  useEffect(() => {
    if (currentView === 'admin') {
      document.title = 'ORZEN Admin Workspace';
      return;
    }

    const baseTitle =
      websiteSettings.seoConfig?.metaTitle?.trim() ||
      'ORZEN — THE ART OF STYLE | Luxury Menswear Bangladesh';
    const baseDesc =
      websiteSettings.seoConfig?.metaDescription?.trim() ||
      'Shop tailored shirts, panjabi, outerwear, footwear & monochrome menswear in Bangladesh. Cash on Delivery, bKash & Nagad nationwide.';
    const heroImg = websiteSettings.heroBanners?.[0]?.imageUrl;
    const verification = websiteSettings.seoConfig?.googleSiteVerification;

    let title = baseTitle;
    let description = baseDesc;
    let imageUrl = heroImg;
    let path = '/';

    if (currentView === 'shop') {
      const catLabel = selectedCategory && selectedCategory !== 'All' ? `${selectedCategory} Collection` : 'All Collections';
      title = `${catLabel} | ORZEN`;
      description = `Browse ${catLabel} at ORZEN — tailored menswear, panjabi, outerwear & accessories delivered across Bangladesh.`;
      path = selectedCategory && selectedCategory !== 'All' ? `/shop?category=${encodeURIComponent(selectedCategory)}` : '/shop';
    } else if (currentView === 'product' && activeProduct) {
      title = `${activeProduct.name} | ORZEN`;
      description = (activeProduct.description || baseDesc).slice(0, 158);
      imageUrl = activeProduct.images?.[0] || heroImg;
      path = `/product/${encodeURIComponent(activeProduct.slug)}`;
    } else if (currentView === 'journal') {
      title = 'Editorial Lookbook & Style Journal | ORZEN';
      description = 'Explore ORZEN lookbook films, tailoring stories, and fabric craft guides from Dhaka.';
      path = '/journal';
    } else if (currentView === 'philosophy') {
      title = 'Our Atelier Story & Craft | ORZEN';
      description = 'Discover ORZEN — architectural monochrome menswear tailored in Dhaka with nationwide delivery across Bangladesh.';
      path = '/philosophy';
    } else if (currentView === 'track-order') {
      title = 'Track Your Order Live | ORZEN';
      description = 'Check live order status and courier tracking details for your ORZEN shipment.';
      path = '/track-order';
    } else if (currentView === 'checkout') {
      title = 'Express Checkout | ORZEN';
      description = 'Complete your ORZEN menswear order with Cash on Delivery, bKash, or Nagad.';
      path = '/checkout';
    } else if (currentView === 'wishlist') {
      title = 'Saved Wishlist | ORZEN';
      description = 'Your saved luxury menswear pieces at ORZEN.';
      path = '/wishlist';
    } else if (currentView === 'account') {
      title = 'Client Account & Order History | ORZEN';
      description = 'Manage your saved delivery address and track ORZEN orders.';
      path = '/account';
    }

    applyPageSeo({
      title,
      description,
      path,
      imageUrl,
      googleSiteVerification: verification,
    });
    trackPageView(path, title);
  }, [currentView, selectedCategory, activeProduct, websiteSettings]);

  const handleRefreshAll = async () => {
    await loadPublicStoreData();
    if (isAdmin) await loadAdminData();
  };

  const bagCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <ErrorBoundary>
      {currentView === 'admin' ? (
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center bg-[#F5F1EC] text-xs tracking-[0.22em] uppercase text-[#554341]">
              Loading ORZEN Admin...
            </div>
          }
        >
          <AdminDashboard
            language={language}
            onToggleLanguage={setLanguage}
            authReady={authReady}
            user={user}
            isAdmin={isAdmin}
            activeSection={adminTarget === 'login' ? 'overview' : adminTarget}
            isLoginRoute={adminTarget === 'login'}
            onSelectSection={(sec) => navigate('admin', undefined, undefined, sec)}
            onRedirectToLogin={() => navigate('admin', undefined, undefined, 'login')}
            products={products}
            hasFirestoreProducts={hasFirestoreProducts}
            blogPosts={blogPosts}
            hasFirestoreBlogPosts={hasFirestoreBlogPosts}
            categories={categories}
            orders={orders}
            customers={customers}
            reviews={reviews}
            coupons={coupons}
            shippingSettings={shippingSettings}
            websiteSettings={websiteSettings}
            paymentRecords={paymentRecords}
            adminRecords={adminRecords}
            onRefresh={handleRefreshAll}
            onExitAdmin={() => navigate('home')}
          />
        </Suspense>
      ) : (
        <div className="min-h-screen flex flex-col bg-[#F5EFE8] text-[#33080E]">
          <Header
            currentView={currentView}
            language={language}
            onToggleLanguage={setLanguage}
            onNavigate={(view, cat) => navigate(view, cat)}
            bagCount={bagCount}
            wishlistCount={wishlistIds.length}
            onOpenBag={() => setBagOpen(true)}
            isAdmin={isAdmin}
            userEmail={user?.email}
            searchQuery={searchQuery}
            onSearchSubmit={(q) => {
              setSearchQuery(q);
              navigate('shop');
            }}
            websiteSettings={websiteSettings}
          />

          <main className="flex-1">
            <Suspense
              fallback={
                <div className="min-h-[60vh] flex items-center justify-center text-xs tracking-[0.22em] uppercase text-[#5C4948]">
                  Loading ORZEN...
                </div>
              }
            >
            {currentView === 'home' && (
              <HomeView
                language={language}
                products={products}
                categories={categories}
                reviews={reviews}
                blogPosts={blogPosts}
                websiteSettings={websiteSettings}
                wishlistIds={wishlistIds}
                onToggleWishlist={handleToggleWishlist}
                onSelectProduct={handleSelectProduct}
                onQuickAdd={(p, color) => handleAddToCart(p, undefined, color)}
                onAddLookPiece={(p, size, color) => handleAddToCart(p, size, color, 1, false)}
                onAddFullLook={handleAddFullLook}
                onNavigate={(view, cat) => navigate(view, cat)}
              />
            )}

            {currentView === 'shop' && (
              <ShopView
                language={language}
                products={products}
                categories={categories}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                wishlistIds={wishlistIds}
                recentlyViewedIds={recentlyViewedIds}
                onToggleWishlist={handleToggleWishlist}
                onSelectProduct={handleSelectProduct}
                onQuickAdd={(p, color) => handleAddToCart(p, undefined, color)}
              />
            )}

            {currentView === 'product' && activeProduct && (
              <ProductDetailView
                product={activeProduct}
                initialColor={activeProductInitialColor}
                language={language}
                allProducts={products}
                reviews={reviews}
                websiteSettings={websiteSettings}
                wishlistIds={wishlistIds}
                recentlyViewedIds={recentlyViewedIds}
                onBack={() => navigate('shop')}
                onToggleWishlist={handleToggleWishlist}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
                onWhatsAppDirectOrder={handleWhatsAppDirectOrder}
                onSelectProduct={handleSelectProduct}
                onQuickAdd={(p, color) => handleAddToCart(p, undefined, color)}
                onReviewSubmitted={(rev) => setReviews((prev) => [rev, ...prev])}
              />
            )}

            {currentView === 'checkout' && (
              <CheckoutView
                language={language}
                items={cart}
                coupons={coupons}
                shippingSettings={shippingSettings}
                websiteSettings={websiteSettings}
                customerProfile={customerProfile}
                onOrderSuccess={() => {
                  setCart([]);
                  if (isAdmin) loadAdminData();
                }}
                onTrackOrder={(ordNo, phone) => {
                  setTrackPrefill({ orderNumber: ordNo, phone });
                  navigate('track-order');
                }}
                onBackToShop={() => navigate('shop')}
              />
            )}

            {currentView === 'track-order' && (
              <OrderTrackingView
                language={language}
                initialOrderNumber={trackPrefill.orderNumber}
                initialPhone={trackPrefill.phone}
              />
            )}

            {currentView === 'wishlist' && (
              <WishlistView
                language={language}
                products={products}
                wishlistIds={wishlistIds}
                onToggleWishlist={handleToggleWishlist}
                onSelectProduct={handleSelectProduct}
                onQuickAdd={(p, color) => handleAddToCart(p, undefined, color)}
                onExploreShop={() => navigate('shop')}
              />
            )}

            {currentView === 'account' && (
              <AccountView
                language={language}
                user={user}
                isAdmin={isAdmin}
                customerProfile={customerProfile}
                onProfileSaved={setCustomerProfile}
                onOpenAdmin={() => navigate('admin', undefined, undefined, 'overview')}
                onTrackOrder={(ordNo, phone) => {
                  setTrackPrefill({ orderNumber: ordNo, phone });
                  navigate('track-order');
                }}
              />
            )}

            {currentView === 'philosophy' && (
              <StoryView
                language={language}
                websiteSettings={websiteSettings}
                onNavigate={(v) => navigate(v)}
              />
            )}

            {currentView === 'journal' && (
              <JournalView
                language={language}
                posts={blogPosts}
                onNavigate={(view, cat) => navigate(view, cat)}
              />
            )}
            </Suspense>
          </main>

          <Footer
            language={language}
            websiteSettings={websiteSettings}
            isAdmin={isAdmin}
            onNavigate={(view, cat) => navigate(view, cat)}
            onOpenAdminLogin={() =>
              navigate('admin', undefined, undefined, isAdmin ? 'overview' : 'login')
            }
          />

          <CartDrawer
            open={bagOpen}
            onClose={() => setBagOpen(false)}
            items={cart}
            language={language}
            shippingSettings={shippingSettings}
            onUpdateQty={(idx, qty) => {
              if (qty <= 0) {
                setCart((prev) => prev.filter((_, i) => i !== idx));
              } else {
                setCart((prev) =>
                  prev.map((item, i) => (i === idx ? { ...item, quantity: qty } : item))
                );
              }
            }}
            onRemoveItem={(idx) => setCart((prev) => prev.filter((_, i) => i !== idx))}
            onCheckout={() => {
              setBagOpen(false);
              navigate('checkout');
            }}
          />

          {toast && (
            <div className="fixed bottom-6 right-6 z-50 bg-[#4A0D15] text-[#FAF5EE] px-5 py-3 text-xs tracking-[0.14em] shadow-xl border border-[#72202B]">
              {toast}
            </div>
          )}
        </div>
      )}
    </ErrorBoundary>
  );
}
