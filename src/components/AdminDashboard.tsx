import React, { useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Boxes,
  CreditCard,
  FolderTree,
  Globe,
  Image as ImageIcon,
  LayoutDashboard,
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
import { User as FirebaseUser } from 'firebase/auth';
import { collection, doc, writeBatch } from 'firebase/firestore';
import {
  auth,
  createUserWithEmailAndPassword,
  db,
  googleProvider,
  PRIMARY_ADMIN_EMAIL,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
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
import { AdminOverviewAnalytics } from './admin/AdminOverviewAnalytics';
import { AdminCatalogInventory } from './admin/AdminCatalogInventory';
import { AdminOrdersCustomers } from './admin/AdminOrdersCustomers';
import { AdminSettingsPanel } from './admin/AdminSettingsPanel';

interface AdminDashboardProps {
  language: Language;
  user: FirebaseUser | null;
  isAdmin: boolean;
  products: Product[];
  hasFirestoreProducts: boolean;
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
  { id: 'analytics', label: '2. Sales Analytics', labelBn: '২. সেলস অ্যানালিটিক্স', icon: BarChart3 },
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
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  language,
  user,
  isAdmin,
  products,
  hasFirestoreProducts,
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
  const [activeSection, setActiveSection] = useState<AdminSection>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState(PRIMARY_ADMIN_EMAIL);
  const [adminPassword, setAdminPassword] = useState('');
  const [emailMode, setEmailMode] = useState<'login' | 'setup'>('login');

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
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirErr: unknown) {
          setAuthError(
            redirErr instanceof Error ? redirErr.message : 'Google Sign-In failed.'
          );
        }
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          language === 'bn'
            ? 'এই ডোমেইনে Google পপ-আপ চালু নেই। নিচে ইমেইল ও পাসওয়ার্ড দিয়ে অথবা সরাসরি প্রিভিউ অ্যাডমিন লিংকে লগইন করুন।'
            : 'Google Sign-In popup is not authorized on this domain yet. Sign in using verified Email & Password below.'
        );
      } else {
        setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    setAuthBusy(true);
    const cleanedEmail = adminEmail.trim().toLowerCase();
    try {
      if (emailMode === 'login') {
        const cred = await signInWithEmailAndPassword(auth, cleanedEmail, adminPassword);
        if (!cred.user.emailVerified) {
          await sendEmailVerification(cred.user);
          setAuthNotice(
            language === 'bn'
              ? `${cleanedEmail} ঠিকানায় ভেরিফিকেশন লিংক পাঠানো হয়েছে। Gmail ইনবক্স থেকে লিংকে ক্লিক করে "Verify & Refresh" চাপুন।`
              : `Verification email sent to ${cleanedEmail}. Open Gmail to verify, then click "I Verified — Refresh".`
          );
        }
      } else {
        const cred = await createUserWithEmailAndPassword(auth, cleanedEmail, adminPassword);
        await sendEmailVerification(cred.user);
        setAuthNotice(
          language === 'bn'
            ? `অ্যাডমিন পাসওয়ার্ড সেট হয়েছে এবং ${cleanedEmail}-এ ভেরিফিকেশন ইমেইল পাঠানো হয়েছে। Gmail থেকে লিংকে ক্লিক করে রিফ্রেশ করুন।`
            : `Admin password created & verification email sent to ${cleanedEmail}. Verify via Gmail, then click Refresh.`
        );
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/email-already-in-use') {
        setEmailMode('login');
        setAuthError(
          language === 'bn'
            ? 'এই ইমেইল আগে থেকেই নিবন্ধিত আছে—উপরে পাসওয়ার্ড দিয়ে Sign In করুন অথবা "Reset Password" ব্যবহার করুন।'
            : 'This email already has an account. Sign in with your password or click Reset Password.'
        );
      } else {
        setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  if (!user || !isAdmin) {
    const needsEmailVerify = Boolean(user && user.email === PRIMARY_ADMIN_EMAIL && !user.emailVerified);
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4 sm:p-6 bg-[#F6F6F4] text-[#0B0B0B]">
        <div className="max-w-md w-full border border-[#E5E5E5] bg-white p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-2">
            <ShieldCheck className="w-8 h-8 mx-auto text-[#0B0B0B]" />
            <p className="text-[11px] tracking-[0.24em] uppercase text-[#767676]">
              RESTRICTED ACCESS
            </p>
            <h1 className="font-editorial text-3xl font-medium">ORZEN Admin Portal</h1>
          </div>

          {needsEmailVerify ? (
            <div className="space-y-4 border border-[#0B0B0B] bg-[#F6F6F4] p-4 text-left">
              <p className="text-xs font-semibold text-[#0B0B0B]">
                {language === 'bn'
                  ? 'ইমেইল ভেরিফিকেশন বাকি আছে'
                  : 'Email Verification Required'}
              </p>
              <p className="text-xs text-[#5C5C5C] leading-relaxed">
                {language === 'bn'
                  ? `${user?.email}-এর Gmail ইনবক্সে পাঠানো ভেরিফিকেশন লিংকে ক্লিক করে নিচের বাটনে চাপ দিন:`
                  : `Click the verification link sent to ${user?.email}, then tap Continue below:`}
              </p>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={async () => {
                    if (!user) return;
                    setAuthBusy(true);
                    try {
                      await user.reload();
                      await user.getIdToken(true);
                      window.location.reload();
                    } finally {
                      setAuthBusy(false);
                    }
                  }}
                  className="w-full py-3 bg-[#0B0B0B] text-white text-xs tracking-[0.18em] uppercase font-semibold"
                >
                  {language === 'bn' ? 'ভেরিফাই সম্পন্ন — ড্যাশবোর্ড খুলুন' : 'I Verified — Refresh'}
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={async () => {
                    if (!user) return;
                    setAuthBusy(true);
                    try {
                      await sendEmailVerification(user);
                      setAuthNotice('Verification link re-sent to your Gmail.');
                    } catch (err) {
                      setAuthError(err instanceof Error ? err.message : 'Unable to send email.');
                    } finally {
                      setAuthBusy(false);
                    }
                  }}
                  className="w-full py-2.5 border border-[#0B0B0B] bg-white text-xs tracking-[0.16em] uppercase"
                >
                  Resend Verification Email
                </button>
                <button
                  type="button"
                  onClick={() => signOut(auth)}
                  className="w-full py-2 text-xs text-[#5C5C5C] underline"
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="text-xs text-[#5C5C5C] leading-relaxed text-center">
                {language === 'bn'
                  ? `অ্যাডমিন অ্যাকাউন্ট (${PRIMARY_ADMIN_EMAIL}) দিয়ে Google অথবা ইমেইল-পাসওয়ার্ড ব্যবহার করে প্রবেশ করুন।`
                  : `Sign in with your verified administrator account (${PRIMARY_ADMIN_EMAIL}) via Google or Email & Password.`}
              </p>

              <button
                type="button"
                disabled={authBusy}
                onClick={handleGoogleAdminLogin}
                className="w-full py-3.5 bg-[#0B0B0B] text-white text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#1F1F1F] disabled:opacity-50"
              >
                {authBusy ? 'Please wait...' : 'Sign In as Admin with Google'}
              </button>

              <div className="flex items-center gap-3 text-[11px] text-[#767676]">
                <div className="h-px flex-1 bg-[#E5E5E5]" />
                <span>OR USE EMAIL & PASSWORD</span>
                <div className="h-px flex-1 bg-[#E5E5E5]" />
              </div>

              <form onSubmit={handleEmailAdminSubmit} className="space-y-3 text-left">
                <div>
                  <label className="block text-xs font-medium mb-1">Admin Email</label>
                  <input
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className="w-full px-3 py-2.5 border border-[#E5E5E5] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Enter at least 6 characters"
                    className="w-full px-3 py-2.5 border border-[#E5E5E5] text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-3 border border-[#0B0B0B] bg-white text-[#0B0B0B] text-xs tracking-[0.18em] uppercase font-semibold hover:bg-[#0B0B0B] hover:text-white transition-colors disabled:opacity-50"
                >
                  {emailMode === 'login' ? 'Sign In with Email' : 'Create Admin Password'}
                </button>
              </form>

              <div className="flex items-center justify-between text-[11px] text-[#5C5C5C]">
                <button
                  type="button"
                  onClick={() => setEmailMode(emailMode === 'login' ? 'setup' : 'login')}
                  className="underline hover:text-[#0B0B0B]"
                >
                  {emailMode === 'login' ? 'First time? Set Password' : 'Already set? Sign In'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!adminEmail.trim()) return;
                    setAuthError(null);
                    try {
                      await sendPasswordResetEmail(auth, adminEmail.trim());
                      setAuthNotice(`Password reset email sent to ${adminEmail.trim()}.`);
                    } catch (err) {
                      setAuthError(err instanceof Error ? err.message : 'Unable to send reset email.');
                    }
                  }}
                  className="underline hover:text-[#0B0B0B]"
                >
                  Reset Password
                </button>
              </div>
            </>
          )}

          {authError && (
            <div className="border border-[#0B0B0B] bg-[#F6F6F4] p-3 text-xs text-[#0B0B0B] text-left">
              {authError}
            </div>
          )}
          {authNotice && (
            <div className="border border-[#E5E5E5] bg-[#F6F6F4] p-3 text-xs text-[#0B0B0B] text-left">
              {authNotice}
            </div>
          )}

          <button
            type="button"
            onClick={onExitAdmin}
            className="w-full py-3 border border-[#E5E5E5] text-xs tracking-[0.18em] uppercase hover:border-[#0B0B0B]"
          >
            Return to Storefront
          </button>
        </div>
      </div>
    );
  }

  const currentMeta = SECTIONS.find((s) => s.id === activeSection) || SECTIONS[0];

  const SidebarNav = (
    <div className="flex flex-col h-full bg-[#0B0B0B] text-white">
      <div className="p-6 border-b border-[#1F1F1F] flex items-center justify-between">
        <OrzenLogo variant="light" size="sm" logoUrl={websiteSettings.logoUrl} />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1 text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {SECTIONS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveSection(item.id);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-left text-xs transition-colors ${
                active
                  ? 'bg-white text-[#0B0B0B] font-semibold'
                  : 'text-[#D4D4D4] hover:bg-[#1F1F1F] hover:text-white'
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

      <div className="p-4 border-t border-[#1F1F1F]">
        <button
          type="button"
          onClick={onExitAdmin}
          className="w-full py-2.5 border border-white/30 text-xs tracking-[0.18em] uppercase flex items-center justify-center gap-2 hover:bg-white hover:text-[#0B0B0B] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Store
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F6F4] text-[#0B0B0B] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 sticky top-0 h-screen">
        {SidebarNav}
      </aside>

      {/* Mobile / Tablet Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{SidebarNav}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-[#E5E5E5] px-4 sm:px-8 py-4 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 border border-[#E5E5E5]"
              aria-label="Open admin menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div>
              <p className="text-[10px] tracking-[0.22em] uppercase text-[#767676]">
                ORZEN ADMIN SUITE
              </p>
              <h1 className="font-editorial text-xl sm:text-2xl font-medium">
                {language === 'bn' ? currentMeta.labelBn : currentMeta.label}
              </h1>
            </div>
          </div>

          <span className="hidden sm:inline text-xs text-[#767676]">{user.email}</span>
        </header>

        <main className="p-4 sm:p-8 flex-1">
          {(activeSection === 'overview' || activeSection === 'analytics') && (
            <AdminOverviewAnalytics
              mode={activeSection}
              orders={orders}
              products={products}
              customers={customers}
              reviews={reviews}
              hasFirestoreProducts={hasFirestoreProducts}
              onSeedStarterData={handleSeedStarterData}
              seeding={seeding}
              onSelectSection={setActiveSection}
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
        </main>
      </div>
    </div>
  );
};
