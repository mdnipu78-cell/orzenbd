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
import { auth, db, googleProvider, signInWithPopup } from '../lib/firebase';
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

  if (!user || !isAdmin) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6 bg-[#F6F6F4]">
        <div className="max-w-md w-full border border-[#E5E5E5] bg-white p-8 text-center space-y-5">
          <ShieldCheck className="w-8 h-8 mx-auto text-[#0B0B0B]" />
          <div>
            <p className="text-[11px] tracking-[0.24em] uppercase text-[#767676] mb-1">
              RESTRICTED ACCESS
            </p>
            <h1 className="font-editorial text-3xl font-medium">ORZEN Admin Portal</h1>
          </div>
          <p className="text-xs text-[#5C5C5C] leading-relaxed">
            Sign in with your verified administrator Google account (`mdnipu78@gmail.com`) or an authorized `/admins` UID to manage store inventory, orders, and configuration.
          </p>
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => signInWithPopup(auth, googleProvider)}
              className="w-full py-3.5 bg-[#0B0B0B] text-white text-xs tracking-[0.2em] uppercase font-semibold"
            >
              Sign In as Admin with Google
            </button>
            <button
              type="button"
              onClick={onExitAdmin}
              className="w-full py-3 border border-[#E5E5E5] text-xs tracking-[0.18em] uppercase"
            >
              Return to Storefront
            </button>
          </div>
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
