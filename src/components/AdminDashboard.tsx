import React, { useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Boxes,
  CreditCard,
  Film,
  FolderTree,
  Globe,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquareQuote,
  Package,
  Percent,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { GoogleAuthProvider, User as FirebaseUser } from 'firebase/auth';
import { collection, doc, writeBatch } from 'firebase/firestore';
import {
  auth,
  db,
  PRIMARY_ADMIN_EMAIL,
  signInWithPopup,
  signOut,
} from '../lib/firebase';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_SHIPPING_SETTINGS,
  DEFAULT_WEBSITE_SETTINGS,
  STARTER_CATALOG_SEED,
  STARTER_COUPONS_SEED,
} from '../data/defaults';
import {
  AdminSection,
  AdminUserRecord,
  BlogPost,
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
} from '../types/store';
import { OrzenLogo } from './OrzenLogo';
import { PWAInstallButton } from './PWAInstallButton';
import { OfflineIndicator } from './OfflineIndicator';
import { AdminOverviewAnalytics } from './admin/AdminOverviewAnalytics';
import { AdminCatalogInventory } from './admin/AdminCatalogInventory';
import { AdminOrdersCustomers } from './admin/AdminOrdersCustomers';
import { AdminSettingsPanel } from './admin/AdminSettingsPanel';
import { AdminBlogManager } from './admin/AdminBlogManager';

interface AdminDashboardProps {
  language: Language;
  onToggleLanguage?: (lang: Language) => void;
  authReady: boolean;
  user: FirebaseUser | null;
  isAdmin: boolean;
  activeSection: AdminSection;
  isLoginRoute?: boolean;
  onSelectSection: (section: AdminSection) => void;
  onRedirectToLogin: () => void;
  products: Product[];
  hasFirestoreProducts: boolean;
  blogPosts: BlogPost[];
  hasFirestoreBlogPosts: boolean;
  categories: Category[];
  orders: Order[];
  customers: CustomerProfile[];
  reviews: ProductReview[];
  coupons: Coupon[];
  shippingSettings: ShippingSettings;
  websiteSettings: WebsiteSettings;
  paymentRecords: PaymentRecord[];
  adminRecords: AdminUserRecord[];
  onRefresh: () => Promise<void>;
  onExitAdmin: () => void;
}

const SECTIONS: {
  id: AdminSection;
  label: string;
  labelBn: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'overview', label: '1. Dashboard Overview', labelBn: '১. ড্যাশবোর্ড', icon: LayoutDashboard },
  { id: 'analytics', label: '2. Sales & Reports', labelBn: '২. সেলস ও রিপোর্ট', icon: BarChart3 },
  { id: 'products', label: '3. Products Management', labelBn: '৩. প্রোডাক্ট ম্যানেজমেন্ট', icon: Package },
  { id: 'categories', label: '4. Categories Management', labelBn: '৪. ক্যাটাগরি', icon: FolderTree },
  { id: 'orders', label: '5. Orders Management', labelBn: '৫. অর্ডারসমূহ', icon: ShoppingBag },
  { id: 'whatsapp-orders', label: '6. WhatsApp Orders', labelBn: '৬. হোয়াটসঅ্যাপ অর্ডার', icon: MessageCircle },
  { id: 'customers', label: '7. Customers Management', labelBn: '৭. কাস্টমার', icon: Users },
  { id: 'inventory', label: '8. Inventory Management', labelBn: '৮. ইনভেন্টরি স্টক', icon: Boxes },
  { id: 'coupons', label: '9. Coupons & Discounts', labelBn: '৯. কুপন ও ছাড়', icon: Percent },
  { id: 'payments', label: '10. Payment Settings', labelBn: '১০. পেমেন্ট সেটিংস', icon: CreditCard },
  { id: 'shipping', label: '11. Shipping Settings', labelBn: '১১. শিপিং চার্জ', icon: Truck },
  { id: 'reviews', label: '12. Customer Reviews', labelBn: '১২. কাস্টমার রিভিউ', icon: MessageSquareQuote },
  { id: 'banners', label: '13. Homepage Banners', labelBn: '১৩. হোমপেজ ব্যানার', icon: ImageIcon },
  { id: 'website', label: '14. Website Settings', labelBn: '১৪. ওয়েবসাইট সেটিংস', icon: Globe },
  { id: 'security', label: '15. Admin Profile & Security', labelBn: '১৫. অ্যাডমিন নিরাপত্তা', icon: ShieldCheck },
  { id: 'blog', label: '16. Journal & Video Blog', labelBn: '১৬. ব্লগ ও ভিডিও পোস্ট', icon: Film },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  language,
  onToggleLanguage,
  authReady,
  user,
  isAdmin,
  activeSection,
  isLoginRoute = false,
  onSelectSection,
  onRedirectToLogin,
  products,
  hasFirestoreProducts,
  blogPosts,
  hasFirestoreBlogPosts,
  categories,
  orders,
  customers,
  reviews,
  coupons,
  shippingSettings,
  websiteSettings,
  paymentRecords,
  adminRecords,
  onRefresh,
  onExitAdmin,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const handleSeedStarterData = async () => {
    setSeeding(true);
    try {
      const batch = writeBatch(db);
      DEFAULT_CATEGORIES.forEach((cat) => {
        batch.set(doc(db, 'categories', cat.id), cat);
      });
      STARTER_CATALOG_SEED.forEach((prod) => {
        batch.set(doc(collection(db, 'products')), prod);
      });
      STARTER_COUPONS_SEED.forEach((coup) => {
        batch.set(doc(db, 'coupons', coup.code), coup);
      });
      batch.set(doc(db, 'shippingSettings', 'main'), DEFAULT_SHIPPING_SETTINGS);
      batch.set(doc(db, 'websiteSettings', 'main'), DEFAULT_WEBSITE_SETTINGS);
      await batch.commit();
      await onRefresh();
    } finally {
      setSeeding(false);
    }
  };

  const handleGoogleAdminLogin = async () => {
    setAuthError(null);
    setAuthNotice(null);
    setAuthBusy(true);
    try {
      const adminProvider = new GoogleAuthProvider();
      adminProvider.setCustomParameters({
        login_hint: PRIMARY_ADMIN_EMAIL,
      });
      const cred = await signInWithPopup(auth, adminProvider);
      const signedEmail = cred.user.email?.toLowerCase() || '';
      if (signedEmail && signedEmail !== PRIMARY_ADMIN_EMAIL.toLowerCase()) {
        setAuthNotice(
          `Signed in as ${cred.user.email}. Please sign out and select ${PRIMARY_ADMIN_EMAIL}.`
        );
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked') {
        setAuthError(
          language === 'bn'
            ? 'ব্রাউজারে পপ-আপ ব্লক হয়েছে। Chrome-এ নতুন ট্যাবে খুলে Pop-ups Allow করে আবার চাপ দিন। (auth/popup-blocked)'
            : 'Browser blocked the Google sign-in popup. Open in a new Chrome tab or allow pop-ups and try again. (auth/popup-blocked)'
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setAuthError(
          language === 'bn'
            ? `সাইন-ইন সম্পন্ন না করেই পপ-আপ বন্ধ হয়েছে। আবার চাপ দিয়ে ${PRIMARY_ADMIN_EMAIL} সিলেক্ট করুন।`
            : `Sign-in popup was closed before completing login. Please try again and choose ${PRIMARY_ADMIN_EMAIL}.`
        );
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          language === 'bn'
            ? `এই ডোমেইনটি (${window.location.hostname}) Firebase Console -> Authentication -> Settings -> Authorized domains-এ যুক্ত করতে হবে। (auth/unauthorized-domain)`
            : `Domain "${window.location.hostname}" must be listed in Firebase Console -> Authentication -> Settings -> Authorized domains. (auth/unauthorized-domain)`
        );
      } else {
        setAuthError(
          err instanceof Error
            ? `${err.message}${code ? ` (${code})` : ''}`
            : 'Google Sign-In failed.'
        );
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAdminSignOut = async () => {
    await signOut(auth);
    onRedirectToLogin();
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#F5F1EC] text-[#28090D] p-6">
        <ShieldCheck className="w-7 h-7 animate-pulse text-[#28090D]" />
        <p className="text-xs tracking-[0.2em] uppercase text-[#554341]">
          {language === 'bn' ? 'অ্যাডমিন সেশন যাচাই হচ্ছে...' : 'Verifying ORZEN Admin Session...'}
        </p>
      </div>
    );
  }

  if (!user || !isAdmin || isLoginRoute) {
    const wrongAccountSignedIn = Boolean(user && !isAdmin);
    return (
      <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-[#F5F1EC] text-[#28090D]">
        <div className="max-w-md w-full border border-[#E4DCD4] bg-[#FFFDF9] rounded-3xl p-6 sm:p-8 space-y-5 shadow-sm">
          <div className="text-center space-y-2.5">
            <div className="flex justify-center">
              <OrzenLogo variant="dark" size="lg" logoUrl={websiteSettings.logoUrl} />
            </div>
            <p className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.2em] uppercase text-[#6E5B59]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#28090D]" />
              Restricted Admin Access
            </p>
            <h1 className="font-editorial text-3xl font-medium">ORZEN Admin Login</h1>
          </div>

          {wrongAccountSignedIn && user && (
            <div className="border border-[#28090D]/25 bg-[#F5F1EC] rounded-2xl p-4 text-left space-y-2">
              <p className="text-xs font-semibold text-[#28090D]">
                Access Denied: {user.email || 'Current account'} is not an authorized ORZEN Admin
              </p>
              <p className="text-[11px] text-[#554341]">
                Customer accounts cannot access protected admin pages. Sign out and log in with {PRIMARY_ADMIN_EMAIL} or an authorized admin account.
              </p>
              <button
                type="button"
                onClick={handleAdminSignOut}
                className="px-4 py-2 rounded-xl bg-[#28090D] text-[#FAF8F5] text-[11px] tracking-[0.12em] uppercase hover:bg-[#3D1117]"
              >
                Sign Out Current Account
              </button>
            </div>
          )}

          <p className="text-xs text-[#554341] leading-relaxed text-center">
            {language === 'bn'
              ? `অনুমোদিত অ্যাডমিন অ্যাকাউন্ট (${PRIMARY_ADMIN_EMAIL}) দিয়ে লগইন করুন। একবার লগইন করলে রিফ্রেশ করলেও সেশন থাকবে।`
              : `Sign in with your authorized ORZEN Admin Google account (${PRIMARY_ADMIN_EMAIL}) to manage products, orders, and store settings on this domain.`}
          </p>

          <button
            type="button"
            disabled={authBusy}
            onClick={handleGoogleAdminLogin}
            className="w-full py-3.5 rounded-2xl bg-[#28090D] text-[#FAF8F5] text-xs tracking-[0.16em] uppercase font-semibold hover:bg-[#3D1117] transition-colors disabled:opacity-50"
          >
            {authBusy ? 'Please wait...' : 'Sign In as Admin with Google'}
          </button>

          {authError && (
            <div className="border border-[#28090D]/30 bg-[#F5F1EC] rounded-2xl p-3.5 text-xs text-[#28090D] text-left">
              {authError}
            </div>
          )}
          {authNotice && (
            <div className="border border-[#E4DCD4] bg-[#F5F1EC] rounded-2xl p-3.5 text-xs text-[#28090D] text-left">
              {authNotice}
            </div>
          )}

          <PWAInstallButton language={language} variant="banner" />

          <button
            type="button"
            onClick={onExitAdmin}
            className="w-full py-3 rounded-2xl border border-[#E4DCD4] text-xs tracking-[0.16em] uppercase text-[#554341] hover:border-[#28090D] hover:text-[#28090D] transition-colors"
          >
            Return to Storefront
          </button>
        </div>
        <OfflineIndicator language={language} />
      </div>
    );
  }

  const currentMeta = SECTIONS.find((s) => s.id === activeSection) || SECTIONS[0];
  const pendingOrdersCount = orders.filter((o) => o.orderStatus === 'Pending').length;

  const SidebarNav = (
    <div className="flex flex-col h-full bg-[#28090D] text-[#FAF8F5] lg:rounded-3xl overflow-hidden shadow-lg">
      <div className="p-5 border-b border-[#FAF8F5]/10 flex items-center justify-between">
        <OrzenLogo variant="light" size="sm" logoUrl={websiteSettings.logoUrl} />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#FAF8F5] hover:bg-[#FAF8F5]/10"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-1">
        {SECTIONS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left text-xs transition-colors ${
                active
                  ? 'bg-[#FAF8F5] text-[#28090D] font-semibold shadow-sm'
                  : 'text-[#DFD3CB] hover:bg-[#FAF8F5]/10 hover:text-[#FAF8F5]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {language === 'bn' ? item.labelBn : item.label}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#FAF8F5]/10 space-y-2">
        <button
          type="button"
          onClick={onExitAdmin}
          className="w-full py-2.5 rounded-xl border border-[#FAF8F5]/25 text-xs tracking-[0.12em] uppercase flex items-center justify-center gap-2 hover:bg-[#FAF8F5] hover:text-[#28090D] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Store
        </button>
        <button
          type="button"
          onClick={handleAdminSignOut}
          className="w-full py-2 text-[11px] tracking-[0.12em] uppercase text-[#B59F9A] hover:text-[#FAF8F5] flex items-center justify-center gap-1.5"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F1EC] text-[#28090D] flex lg:p-4 lg:gap-4">
      {/* Desktop Floating Oxblood Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 sticky top-4 h-[calc(100vh-2rem)]">
        {SidebarNav}
      </aside>

      {/* Mobile / Tablet Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#28090D]/60" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{SidebarNav}</div>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-[#FFFDF9]/95 border-b lg:border border-[#E4DCD4] lg:rounded-2xl px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 sticky top-0 lg:top-4 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#E4DCD4] shrink-0 text-[#28090D]"
              aria-label="Open admin menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <p className="text-[10px] tracking-[0.18em] uppercase text-[#6E5B59]">
                ORZEN Workspace
              </p>
              <h1 className="font-editorial text-lg sm:text-2xl font-medium text-[#28090D] truncate">
                {language === 'bn' ? currentMeta.labelBn : currentMeta.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onToggleLanguage && (
              <div className="flex items-center border border-[#E4DCD4] rounded-xl overflow-hidden text-[10px] tracking-[0.1em] uppercase">
                <button
                  type="button"
                  onClick={() => onToggleLanguage('en')}
                  className={`px-2.5 py-1.5 ${
                    language === 'en' ? 'bg-[#28090D] text-[#FAF8F5] font-semibold' : 'text-[#6E5B59]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => onToggleLanguage('bn')}
                  className={`px-2.5 py-1.5 ${
                    language === 'bn' ? 'bg-[#28090D] text-[#FAF8F5] font-semibold' : 'text-[#6E5B59]'
                  }`}
                >
                  বাং
                </button>
              </div>
            )}
            <PWAInstallButton language={language} variant="header" />
            <span className="hidden md:inline text-xs text-[#6E5B59] pl-1">{user.email}</span>
          </div>
        </header>

        <main className="p-4 sm:px-0 sm:py-5 pb-24 lg:pb-6 flex-1">
          {(activeSection === 'overview' || activeSection === 'analytics') && (
            <AdminOverviewAnalytics
              mode={activeSection}
              language={language}
              orders={orders}
              products={products}
              customers={customers}
              reviews={reviews}
              hasFirestoreProducts={hasFirestoreProducts}
              onSeedStarterData={handleSeedStarterData}
              seeding={seeding}
              onSelectSection={onSelectSection}
            />
          )}

          {(activeSection === 'products' ||
            activeSection === 'categories' ||
            activeSection === 'inventory') && (
            <AdminCatalogInventory
              section={activeSection}
              products={products}
              categories={categories}
              onRefresh={onRefresh}
            />
          )}

          {(activeSection === 'orders' ||
            activeSection === 'whatsapp-orders' ||
            activeSection === 'customers' ||
            activeSection === 'reviews') && (
            <AdminOrdersCustomers
              section={activeSection}
              orders={orders}
              products={products}
              customers={customers}
              reviews={reviews}
              shippingSettings={shippingSettings}
              websiteSettings={websiteSettings}
              onRefresh={onRefresh}
            />
          )}

          {(activeSection === 'coupons' ||
            activeSection === 'payments' ||
            activeSection === 'shipping' ||
            activeSection === 'banners' ||
            activeSection === 'website' ||
            activeSection === 'security') && (
            <AdminSettingsPanel
              section={activeSection}
              coupons={coupons}
              shippingSettings={shippingSettings}
              websiteSettings={websiteSettings}
              paymentRecords={paymentRecords}
              adminRecords={adminRecords}
              onRefresh={onRefresh}
            />
          )}

          {activeSection === 'blog' && (
            <AdminBlogManager
              language={language}
              blogPosts={blogPosts}
              hasFirestorePosts={hasFirestoreBlogPosts}
              onRefresh={onRefresh}
            />
          )}
        </main>
      </div>

      {/* Native-style Mobile App Bottom Tab Bar */}
      <nav
        aria-label="Admin mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#28090D] text-[#FAF8F5] border-t border-[#FAF8F5]/10 grid grid-cols-5 h-16"
      >
        <button
          type="button"
          onClick={() => onSelectSection('overview')}
          className={`flex flex-col items-center justify-center gap-1 text-[10px] tracking-[0.04em] ${
            activeSection === 'overview' ? 'text-[#FAF8F5] font-semibold' : 'text-[#B59F9A]'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>{language === 'bn' ? 'হোম' : 'Home'}</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectSection('orders')}
          className={`relative flex flex-col items-center justify-center gap-1 text-[10px] tracking-[0.04em] ${
            activeSection === 'orders' ? 'text-[#FAF8F5] font-semibold' : 'text-[#B59F9A]'
          }`}
        >
          <div className="relative">
            <ShoppingBag className="w-4 h-4" />
            {pendingOrdersCount > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-1 bg-[#E8D4C3] text-[#28090D] rounded-full text-[9px] font-bold flex items-center justify-center tabular-nums">
                {pendingOrdersCount}
              </span>
            )}
          </div>
          <span>{language === 'bn' ? 'অর্ডার' : 'Orders'}</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectSection('products')}
          className={`flex flex-col items-center justify-center gap-1 text-[10px] tracking-[0.04em] ${
            activeSection === 'products' ? 'text-[#FAF8F5] font-semibold' : 'text-[#B59F9A]'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>{language === 'bn' ? 'পণ্য' : 'Products'}</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectSection('whatsapp-orders')}
          className={`flex flex-col items-center justify-center gap-1 text-[10px] tracking-[0.04em] ${
            activeSection === 'whatsapp-orders' ? 'text-[#FAF8F5] font-semibold' : 'text-[#B59F9A]'
          }`}
        >
          <MessageCircle className="w-4 h-4" />
          <span>{language === 'bn' ? 'হোয়াটসঅ্যাপ' : 'WhatsApp'}</span>
        </button>

        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="flex flex-col items-center justify-center gap-1 text-[10px] tracking-[0.04em] text-[#B59F9A] hover:text-[#FAF8F5]"
        >
          <Menu className="w-4 h-4" />
          <span>{language === 'bn' ? 'সব মেনু' : 'Menu'}</span>
        </button>
      </nav>

      <OfflineIndicator language={language} />
    </div>
  );
};
