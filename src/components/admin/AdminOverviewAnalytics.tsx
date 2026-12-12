import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Database,
  MessageCircle,
  Package,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { formatBDT } from '../../lib/i18n';
import {
  AdminSection,
  CustomerProfile,
  Language,
  Order,
  Product,
  ProductReview,
} from '../../types/store';

interface AdminOverviewAnalyticsProps {
  mode: 'overview' | 'analytics';
  language?: Language;
  orders: Order[];
  products: Product[];
  customers: CustomerProfile[];
  reviews: ProductReview[];
  hasFirestoreProducts: boolean;
  onSeedStarterData: () => Promise<void>;
  seeding: boolean;
  onSelectSection: (section: AdminSection) => void;
}

export const AdminOverviewAnalytics: React.FC<AdminOverviewAnalyticsProps> = ({
  mode,
  language = 'en',
  orders,
  products,
  customers,
  reviews,
  hasFirestoreProducts,
  onSeedStarterData,
  seeding,
  onSelectSection,
}) => {
  const stats = useMemo(() => {
    const validOrders = orders.filter((o) => o.orderStatus !== 'Cancelled');
    const totalRevenue = validOrders.reduce((s, o) => s + (o.total || 0), 0);
    const paidRevenue = validOrders
      .filter((o) => o.paymentStatus === 'Paid')
      .reduce((s, o) => s + (o.total || 0), 0);
    const pendingOrders = orders.filter((o) => o.orderStatus === 'Pending').length;
    const whatsappOrders = orders.filter((o) => o.orderChannel === 'whatsapp').length;
    const activeProducts = products.filter((p) => p.status === 'active');
    const lowStockProducts = products.filter((p) => p.stock <= 5);
    const pendingReviews = reviews.filter((r) => r.status === 'pending').length;

    const byPayment: Record<string, { count: number; total: number }> = {
      COD: { count: 0, total: 0 },
      bKash: { count: 0, total: 0 },
      Nagad: { count: 0, total: 0 },
    };
    const byStatus: Record<string, number> = {};
    const byCategory: Record<string, number> = {};

    validOrders.forEach((o) => {
      const m = o.paymentMethod || 'COD';
      if (!byPayment[m]) byPayment[m] = { count: 0, total: 0 };
      byPayment[m].count += 1;
      byPayment[m].total += o.total || 0;

      byStatus[o.orderStatus] = (byStatus[o.orderStatus] || 0) + 1;

      o.items?.forEach((item) => {
        const matchedProd = products.find((p) => p.id === item.productId || p.sku === item.sku);
        const cat = matchedProd?.category || 'General';
        byCategory[cat] = (byCategory[cat] || 0) + item.price * item.quantity;
      });
    });

    const avgOrderValue = validOrders.length > 0 ? totalRevenue / validOrders.length : 0;

    return {
      totalRevenue,
      paidRevenue,
      validCount: validOrders.length,
      pendingOrders,
      whatsappOrders,
      activeProductsCount: activeProducts.length,
      lowStockProducts,
      pendingReviews,
      byPayment,
      byStatus,
      byCategory,
      avgOrderValue,
    };
  }, [orders, products, reviews]);

  return (
    <div className="space-y-5">
      {/* First-time Firestore database bootstrap helper */}
      {!hasFirestoreProducts && (
        <div className="border border-[#28090D]/25 bg-[#FFFDF9] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs tracking-[0.14em] uppercase font-semibold text-[#28090D] flex items-center gap-2">
              <Database className="w-4 h-4" />
              Firestore Catalog Initialization
            </p>
            <p className="text-xs text-[#554341]">
              Import the starter ORZEN categories and menswear catalog into Firestore to edit stock, pricing, and banners directly.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={onSeedStarterData}
            className="px-5 py-2.5 rounded-xl bg-[#28090D] text-[#FAF8F5] text-xs tracking-[0.14em] uppercase font-semibold shrink-0 hover:bg-[#3D1117] disabled:opacity-50"
          >
            {seeding ? 'Importing...' : 'Import Starter Catalog'}
          </button>
        </div>
      )}

      {/* Top Bento Hero + Quick Summary Strip */}
      {mode === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-2xl bg-gradient-to-br from-[#28090D] via-[#3B0F15] to-[#4E161D] text-[#FAF8F5] p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-2 max-w-xl">
              <p className="text-[11px] tracking-[0.18em] uppercase text-[#E2C8BC]">
                {language === 'bn' ? 'ORZEN বিজনেস কমান্ড' : 'ORZEN Business Overview'}
              </p>
              <h2 className="font-editorial text-2xl sm:text-3xl font-medium leading-tight">
                {language === 'bn'
                  ? 'স্টোরের সব অর্ডার, পণ্য ও স্টক এক স্ক্রিনেই নিয়ন্ত্রণ করুন'
                  : 'Tailored commerce control in one workspace'}
              </h2>
              <p className="text-xs text-[#DFD3CB] leading-relaxed">
                {stats.pendingOrders > 0
                  ? language === 'bn'
                    ? `এই মুহূর্তে ${stats.pendingOrders}টি নতুন অর্ডার কনফার্মেশনের অপেক্ষায় আছে।`
                    : `${stats.pendingOrders} pending order(s) waiting for confirmation and dispatch.`
                  : language === 'bn'
                    ? `${stats.activeProductsCount}টি পণ্য স্টোরে সক্রিয় রয়েছে এবং সব অর্ডার হালনাগাদ আছে।`
                    : `${stats.activeProductsCount} active garments live across the Bangladesh storefront.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onSelectSection('orders')}
                className="px-4 py-2.5 rounded-xl bg-[#FAF8F5] text-[#28090D] text-xs font-semibold tracking-[0.1em] uppercase inline-flex items-center gap-2 hover:bg-[#EFE9E2] transition-colors"
              >
                {language === 'bn' ? 'অর্ডার দেখুন' : 'Manage Orders'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onSelectSection('products')}
                className="px-4 py-2.5 rounded-xl border border-[#FAF8F5]/25 text-[#FAF8F5] text-xs font-semibold tracking-[0.1em] uppercase hover:bg-[#FAF8F5]/10 transition-colors"
              >
                {language === 'bn' ? 'পণ্য যোগ করুন' : 'Manage Catalog'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-[#FFFDF9] border border-[#E4DCD4] p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between border-b border-[#EFE9E2] pb-3">
              <h3 className="text-xs font-semibold tracking-[0.12em] uppercase text-[#28090D]">
                {language === 'bn' ? 'পেমেন্ট ও ডেলিভারি সারাংশ' : 'Settlement Mix'}
              </h3>
              <span className="text-xs text-[#6E5B59] tabular-nums">
                Avg {formatBDT(stats.avgOrderValue)}
              </span>
            </div>
            <div className="space-y-3">
              {Object.entries(stats.byPayment).map(([method, data]) => {
                const pct =
                  stats.totalRevenue > 0
                    ? Math.round((data.total / stats.totalRevenue) * 100)
                    : 0;
                return (
                  <div key={method} className="space-y-1">
                    <div className="flex justify-between text-xs tabular-nums">
                      <span className="font-medium text-[#28090D]">
                        {method} · {data.count}
                      </span>
                      <span className="font-semibold text-[#28090D]">
                        {formatBDT(data.total)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EFE9E2] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#4E161D]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Primary 4-Column Bento KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <motion.div
          whileHover={{ y: -2 }}
          transition={{ duration: 0.16 }}
          onClick={() => onSelectSection('analytics')}
          className="cursor-pointer rounded-2xl border border-[#E4DCD4] bg-[#FFFDF9] p-5 flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between text-xs text-[#6E5B59]">
            <span className="font-medium">
              {language === 'bn' ? 'মোট অর্ডার মূল্য' : 'Total Order Value'}
            </span>
            <TrendingUp className="w-4 h-4 text-[#4E161D]" />
          </div>
          <p className="text-3xl font-editorial font-medium text-[#28090D] tabular-nums">
            {formatBDT(stats.totalRevenue)}
          </p>
          <p className="text-xs text-[#6E5B59] tabular-nums">
            Paid: {formatBDT(stats.paidRevenue)}
          </p>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          transition={{ duration: 0.16 }}
          onClick={() => onSelectSection('orders')}
          className="cursor-pointer rounded-2xl border border-[#E4DCD4] bg-[#FFFDF9] p-5 flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between text-xs text-[#6E5B59]">
            <span className="font-medium">
              {language === 'bn' ? 'মোট অর্ডার' : 'Total Orders'}
            </span>
            <ShoppingBag className="w-4 h-4 text-[#4E161D]" />
          </div>
          <p className="text-3xl font-editorial font-medium text-[#28090D] tabular-nums">
            {orders.length}
          </p>
          <p className="text-xs text-[#6E5B59] tabular-nums">
            Pending: {stats.pendingOrders} · WhatsApp: {stats.whatsappOrders}
          </p>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          transition={{ duration: 0.16 }}
          onClick={() => onSelectSection('products')}
          className="cursor-pointer rounded-2xl border border-[#E4DCD4] bg-[#FFFDF9] p-5 flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between text-xs text-[#6E5B59]">
            <span className="font-medium">
              {language === 'bn' ? 'সক্রিয় পণ্য' : 'Active Catalog'}
            </span>
            <Package className="w-4 h-4 text-[#4E161D]" />
          </div>
          <p className="text-3xl font-editorial font-medium text-[#28090D] tabular-nums">
            {stats.activeProductsCount}
          </p>
          <p className="text-xs text-[#6E5B59] tabular-nums">
            Low stock alerts: {stats.lowStockProducts.length}
          </p>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          transition={{ duration: 0.16 }}
          onClick={() => onSelectSection('customers')}
          className="cursor-pointer rounded-2xl border border-[#E4DCD4] bg-[#FFFDF9] p-5 flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between text-xs text-[#6E5B59]">
            <span className="font-medium">
              {language === 'bn' ? 'নিবন্ধিত কাস্টমার' : 'Registered Clients'}
            </span>
            <Users className="w-4 h-4 text-[#4E161D]" />
          </div>
          <p className="text-3xl font-editorial font-medium text-[#28090D] tabular-nums">
            {customers.length}
          </p>
          <p className="text-xs text-[#6E5B59] tabular-nums">
            Pending reviews: {stats.pendingReviews}
          </p>
        </motion.div>
      </div>

      {mode === 'analytics' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Payment Breakdown */}
          <div className="rounded-2xl border border-[#E4DCD4] bg-[#FFFDF9] p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#EFE9E2] pb-3">
              <h3 className="text-xs tracking-[0.14em] uppercase font-semibold text-[#28090D] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#4E161D]" />
                Revenue by Payment Method
              </h3>
              <span className="text-xs text-[#6E5B59] tabular-nums">
                Avg Order: {formatBDT(stats.avgOrderValue)}
              </span>
            </div>
            <div className="space-y-4">
              {Object.entries(stats.byPayment).map(([method, data]) => {
                const pct =
                  stats.totalRevenue > 0
                    ? Math.round((data.total / stats.totalRevenue) * 100)
                    : 0;
                return (
                  <div key={method} className="space-y-1.5">
                    <div className="flex justify-between text-xs tabular-nums">
                      <span className="font-medium">
                        {method} ({data.count} orders)
                      </span>
                      <span className="font-semibold">
                        {formatBDT(data.total)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#EFE9E2] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#28090D]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Category Revenue Breakdown */}
          <div className="rounded-2xl border border-[#E4DCD4] bg-[#FFFDF9] p-6 space-y-5">
            <div className="border-b border-[#EFE9E2] pb-3">
              <h3 className="text-xs tracking-[0.14em] uppercase font-semibold text-[#28090D]">
                Sales by Menswear Category
              </h3>
            </div>
            {Object.keys(stats.byCategory).length === 0 ? (
              <p className="text-sm text-[#6E5B59] py-6">
                No completed order items yet. Category analytics update automatically as orders arrive.
              </p>
            ) : (
              <div className="space-y-3">
                {Object.entries(stats.byCategory)
                  .sort((a, b) => b[1] - a[1])
                  .map(([cat, amount]) => {
                    const pct =
                      stats.totalRevenue > 0
                        ? Math.min(100, Math.round((amount / stats.totalRevenue) * 100))
                        : 0;
                    return (
                      <div key={cat} className="space-y-1">
                        <div className="flex justify-between text-xs tabular-nums">
                          <span>{cat}</span>
                          <span className="font-semibold">{formatBDT(amount)}</span>
                        </div>
                        <div className="h-2.5 rounded-full bg-[#EFE9E2] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#4E161D]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Recent Orders */}
            <div className="lg:col-span-7 rounded-2xl border border-[#E4DCD4] bg-[#FFFDF9] p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#EFE9E2] pb-3">
                <h3 className="text-xs tracking-[0.14em] uppercase font-semibold text-[#28090D] flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-[#4E161D]" />
                  {language === 'bn' ? 'সাম্প্রতিক অর্ডার' : 'Recent Orders'}
                </h3>
                <button
                  type="button"
                  onClick={() => onSelectSection('orders')}
                  className="text-xs font-medium text-[#4E161D] hover:underline underline-offset-4"
                >
                  {language === 'bn' ? 'সব দেখুন' : 'Manage All'}
                </button>
              </div>

              {orders.length === 0 ? (
                <p className="text-sm text-[#6E5B59] py-8">
                  No customer orders recorded yet. Real web & WhatsApp orders appear here in real time.
                </p>
              ) : (
                <div className="divide-y divide-[#EFE9E2]">
                  {orders.slice(0, 6).map((ord) => (
                    <div key={ord.id} className="py-3 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold text-[#28090D] tabular-nums flex items-center gap-2">
                          {ord.orderNumber}
                          {ord.orderChannel === 'whatsapp' && (
                            <MessageCircle className="w-3.5 h-3.5 text-[#4E161D]" />
                          )}
                        </p>
                        <p className="text-[#6E5B59]">
                          {ord.customerName} · {ord.district}
                        </p>
                      </div>
                      <div className="text-right tabular-nums">
                        <p className="font-semibold text-[#28090D]">{formatBDT(ord.total)}</p>
                        <p className="text-[#6E5B59]">{ord.orderStatus}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Low Stock Alerts */}
            <div className="lg:col-span-5 rounded-2xl border border-[#E4DCD4] bg-[#FFFDF9] p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#EFE9E2] pb-3">
                <h3 className="text-xs tracking-[0.14em] uppercase font-semibold text-[#28090D] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#D97706]" />
                  {language === 'bn' ? 'কম স্টক সতর্কতা (≤ ৫)' : 'Low Stock Alerts (≤ 5)'}
                </h3>
                <button
                  type="button"
                  onClick={() => onSelectSection('inventory')}
                  className="text-xs font-medium text-[#4E161D] hover:underline underline-offset-4"
                >
                  Inventory
                </button>
              </div>

              {stats.lowStockProducts.length === 0 ? (
                <p className="text-sm text-[#6E5B59] py-6 flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#4E161D]" />
                  All catalog items are stocked above threshold.
                </p>
              ) : (
                <div className="divide-y divide-[#EFE9E2]">
                  {stats.lowStockProducts.map((p) => (
                    <div key={p.id} className="py-3 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-medium text-[#28090D]">{p.name}</p>
                        <p className="text-[#6E5B59]">SKU: {p.sku}</p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#28090D] text-[#FAF8F5] tabular-nums font-semibold">
                        {p.stock} left
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Bento Catalog Quick Showcase Grid */}
          <div className="rounded-2xl border border-[#E4DCD4] bg-[#FFFDF9] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EFE9E2] pb-3">
              <h3 className="text-xs tracking-[0.14em] uppercase font-semibold text-[#28090D]">
                {language === 'bn' ? 'ক্যাটালগ হাইলাইটস' : 'Catalog Quick Access'}
              </h3>
              <button
                type="button"
                onClick={() => onSelectSection('products')}
                className="text-xs font-medium text-[#4E161D] hover:underline underline-offset-4"
              >
                {language === 'bn' ? 'সব পণ্য ম্যানেজ করুন' : 'Open Catalog'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {products.slice(0, 4).map((prod) => (
                <motion.button
                  key={prod.id}
                  type="button"
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.16 }}
                  onClick={() => onSelectSection('products')}
                  className="text-left rounded-xl border border-[#E4DCD4] bg-[#F5F1EC]/60 overflow-hidden hover:border-[#28090D] transition-colors"
                >
                  <div className="aspect-[4/3] bg-[#EFE9E2] overflow-hidden">
                    {prod.images?.[0] ? (
                      <img
                        src={prod.images[0]}
                        alt={prod.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#6E5B59] text-xs">
                        {prod.category}
                      </div>
                    )}
                  </div>
                  <div className="p-3.5 space-y-1">
                    <p className="text-[11px] text-[#6E5B59] truncate">
                      {prod.category} · Stock {prod.stock}
                    </p>
                    <p className="text-xs font-semibold text-[#28090D] truncate">{prod.name}</p>
                    <p className="text-xs font-semibold text-[#4E161D] tabular-nums">
                      {formatBDT(
                        prod.salePrice && prod.salePrice > 0 && prod.salePrice < prod.regularPrice
                          ? prod.salePrice
                          : prod.regularPrice
                      )}
                    </p>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
