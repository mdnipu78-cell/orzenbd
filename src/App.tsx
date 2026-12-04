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
import { auth, db, getRedirectResult, PRIMARY_ADMIN_EMAIL } from './lib/firebase';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_SHIPPING_SETTINGS,
  DEFAULT_WEBSITE_SETTINGS,
  STARTER_CATALOG_SEED,
  STARTER_COUPONS_SEED,
} from './data/defaults';
import {
  AdminUserRecord,
  AppView,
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
const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);

const STORAGE_CART_KEY = 'orzen_cart_v2';
const STORAGE_WISHLIST_KEY = 'orzen_wishlist_v2';
const STORAGE_RECENT_KEY = 'orzen_recent_v2';

function resolveRouteFromLocation(): {
  view: AppView;
  category?: string;
  productSlug?: string;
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
  if (path === '/admin') return { view: 'admin' };
  return { view: 'home' };
}

export default function App() {
  const initialRoute = resolveRouteFromLocation();

  const [language, setLanguage] = useState<Language>('en');
  const [currentView, setCurrentView] = useState<AppView>(initialRoute.view);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialRoute.category || 'All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProductSlug, setActiveProductSlug] = useState<string | undefined>(
    initialRoute.productSlug
  );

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
    (view: AppView, category?: string, productSlug?: string) => {
      setCurrentView(view);
      if (category !== undefined) {
        setSelectedCategory(category);
      }
      if (productSlug !== undefined) {
        setActiveProductSlug(productSlug);
      }
      let nextUrl = '/';
      if (view === 'shop') {
        nextUrl =
          category && category !== 'All'
            ? `/shop?category=${encodeURIComponent(category)}`
            : '/shop';
      } else if (view === 'product' && productSlug) {
        nextUrl = `/product/${encodeURIComponent(productSlug)}`;
      } else if (view !== 'home') {
        nextUrl = `/${view}`;
      }
      window.history.pushState({}, '', nextUrl);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  useEffect(() => {
    const onPop = () => {
      const resolved = resolveRouteFromLocation();
      setCurrentView(resolved.view);
      if (resolved.category) setSelectedCategory(resolved.category);
      if (resolved.productSlug) setActiveProductSlug(resolved.productSlug);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const loadPublicStoreData = useCallback(async () => {
    try {
      const [prodSnap, catSnap, coupSnap, shipSnap, siteSnap, revSnap] = await Promise.all([
        getDocs(collection(db, 'products')),
        getDocs(collection(db, 'categories')),
        getDocs(collection(db, 'coupons')),
        getDoc(doc(db, 'shippingSettings', 'main')),
        getDoc(doc(db, 'websiteSettings', 'main')),
        getDocs(query(collection(db, 'reviews'), where('status', '==', 'approved'))),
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
        setWebsiteSettings({ id: siteSnap.id, ...(siteSnap.data() as Omit<WebsiteSettings, 'id'>) });
      }

      setReviews(
        revSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProductReview, 'id'>) }))
      );
    } catch (err) {
      console.error('Public data fetch error:', err);
    }
  }, []);

  const loadAdminData = useCallback(async () => {
    try {
      const [ordSnap, custSnap, revSnap, paySnap, admSnap] = await Promise.all([
        getDocs(collection(db, 'orders')),
        getDocs(collection(db, 'customers')),
        getDocs(collection(db, 'reviews')),
        getDocs(collection(db, 'paymentRecords')),
        getDocs(collection(db, 'admins')),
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
    } catch (err) {
      console.error('Admin data fetch error:', err);
    }
  }, []);

  useEffect(() => {
    getRedirectResult(auth).catch((err) => {
      console.warn('Redirect sign-in note:', err?.code || err);
    });
    loadPublicStoreData();
  }, [loadPublicStoreData]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (!u) {
        setIsAdmin(false);
        setCustomerProfile(null);
        return;
      }

      const isPrimary = Boolean(u.emailVerified && u.email === PRIMARY_ADMIN_EMAIL);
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

  const handleSelectProduct = (product: Product) => {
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
          image: product.images?.[0] || '',
          size: chosenSize,
          color: chosenColor,
          quantity,
          maxStock: product.stock,
        },
      ];
    });
    if (openBag) setBagOpen(true);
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
            <div className="min-h-screen flex items-center justify-center bg-[#F6F6F4] text-xs tracking-[0.22em] uppercase text-[#5C5C5C]">
              Loading ORZEN Admin...
            </div>
          }
        >
          <AdminDashboard
            language={language}
            user={user}
            isAdmin={isAdmin}
            products={products}
            hasFirestoreProducts={hasFirestoreProducts}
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
        <div className="min-h-screen flex flex-col bg-[#FFFFFF] text-[#0B0B0B]">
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
                <div className="min-h-[60vh] flex items-center justify-center text-xs tracking-[0.22em] uppercase text-[#5C5C5C]">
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
                websiteSettings={websiteSettings}
                wishlistIds={wishlistIds}
                onToggleWishlist={handleToggleWishlist}
                onSelectProduct={handleSelectProduct}
                onQuickAdd={(p) => handleAddToCart(p)}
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
                onQuickAdd={(p) => handleAddToCart(p)}
              />
            )}

            {currentView === 'product' && activeProduct && (
              <ProductDetailView
                product={activeProduct}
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
                onQuickAdd={(p) => handleAddToCart(p)}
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
                onQuickAdd={(p) => handleAddToCart(p)}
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
                onOpenAdmin={() => navigate('admin')}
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
            </Suspense>
          </main>

          <Footer
            language={language}
            websiteSettings={websiteSettings}
            onNavigate={(view, cat) => navigate(view, cat)}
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
            <div className="fixed bottom-6 right-6 z-50 bg-[#0B0B0B] text-white px-5 py-3 text-xs tracking-[0.14em] shadow-xl border border-[#333333]">
              {toast}
            </div>
          )}
        </div>
      )}
    </ErrorBoundary>
  );
}
