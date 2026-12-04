import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Database,
  MessageCircle,
  Package,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { formatBDT } from '../../lib/i18n';
import {
  AdminSection,
  CustomerProfile,
  Order,
  Product,
  ProductReview,
} from '../../types/store';

interface AdminOverviewAnalyticsProps {
  mode: 'overview' | 'analytics';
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
      lowStockProducts,
      pendingReviews,
      byPayment,
      byStatus,
      byCategory,
      avgOrderValue,
    };
  }, [orders, products, reviews]);

  return (
    <div className="space-y-8">
      {/* First-time Firestore database bootstrap helper */}
      {!hasFirestoreProducts && (
        <div className="border border-[#0B0B0B] bg-[#F6F6F4] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs tracking-[0.2em] uppercase font-semibold flex items-center gap-2">
              <Database className="w-4 h-4" />
              Firestore Catalog Initialization
            </p>
            <p className="text-xs text-[#5C5C5C]">
              Your live Firestore catalog is empty. Import the 14 menswear categories and 6 initial ORZEN pieces into Firestore so you can edit stock, prices, and banners directly.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={onSeedStarterData}
            className="px-5 py-3 bg-[#0B0B0B] text-white text-xs tracking-[0.18em] uppercase font-semibold shrink-0 hover:bg-[#1F1F1F] disabled:opacity-50"
          >
            {seeding ? 'Importing...' : 'Import Starter Catalog to Firestore'}
          </button>
        </div>
      )}

      {/* Primary KPI Grid (Strictly Real Computed Totals) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="border border-[#E5E5E5] bg-white p-6">
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#767676] mb-2">
            Total Order Value
          </p>
          <p className="text-3xl font-editorial font-medium tabular-nums">
            {formatBDT(stats.totalRevenue)}
          </p>
          <p className="text-xs text-[#5C5C5C] mt-2 tabular-nums">
            Collected/Paid: {formatBDT(stats.paidRevenue)}
          </p>
        </div>

        <div className="border border-[#E5E5E5] bg-white p-6">
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#767676] mb-2">
            Total Orders
          </p>
          <p className="text-3xl font-editorial font-medium tabular-nums">{orders.length}</p>
          <p className="text-xs text-[#5C5C5C] mt-2 tabular-nums">
            Pending: {stats.pendingOrders} · WhatsApp: {stats.whatsappOrders}
          </p>
        </div>

        <div className="border border-[#E5E5E5] bg-white p-6">
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#767676] mb-2">
            Active Catalog & Stock
          </p>
          <p className="text-3xl font-editorial font-medium tabular-nums">
            {products.filter((p) => p.status === 'active').length}
          </p>
          <p className="text-xs text-[#5C5C5C] mt-2 tabular-nums">
            Low stock alerts: {stats.lowStockProducts.length}
          </p>
        </div>

        <div className="border border-[#E5E5E5] bg-white p-6">
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#767676] mb-2">
            Registered Customers
          </p>
          <p className="text-3xl font-editorial font-medium tabular-nums">
            {customers.length}
          </p>
          <p className="text-xs text-[#5C5C5C] mt-2 tabular-nums">
            Pending reviews: {stats.pendingReviews}
          </p>
        </div>
      </div>

      {mode === 'analytics' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Payment Breakdown */}
          <div className="border border-[#E5E5E5] bg-white p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
              <h3 className="text-xs tracking-[0.2em] uppercase font-semibold flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Revenue by Payment Method
              </h3>
              <span className="text-xs text-[#767676] tabular-nums">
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
                    <div className="h-2 bg-[#F6F6F4] border border-[#E5E5E5]">
                      <div className="h-full bg-[#0B0B0B]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Category Revenue Breakdown */}
          <div className="border border-[#E5E5E5] bg-white p-6 space-y-5">
            <div className="border-b border-[#E5E5E5] pb-3">
              <h3 className="text-xs tracking-[0.2em] uppercase font-semibold">
                Sales by Menswear Category
              </h3>
            </div>
            {Object.keys(stats.byCategory).length === 0 ? (
              <p className="text-sm text-[#767676] py-6">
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
                        <div className="h-2 bg-[#F6F6F4]">
                          <div className="h-full bg-[#0B0B0B]" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Recent Orders */}
          <div className="lg:col-span-7 border border-[#E5E5E5] bg-white p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
              <h3 className="text-xs tracking-[0.2em] uppercase font-semibold flex items-center gap-2">
                <ShoppingBag className="w-4 h-4" />
                Recent Orders
              </h3>
              <button
                type="button"
                onClick={() => onSelectSection('orders')}
                className="text-xs underline underline-offset-4"
              >
                Manage All
              </button>
            </div>

            {orders.length === 0 ? (
              <p className="text-sm text-[#767676] py-8">
                No customer orders recorded yet. Real web & WhatsApp orders appear here in real time.
              </p>
            ) : (
              <div className="divide-y divide-[#E5E5E5]">
                {orders.slice(0, 6).map((ord) => (
                  <div key={ord.id} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold tabular-nums flex items-center gap-2">
                        {ord.orderNumber}
                        {ord.orderChannel === 'whatsapp' && (
                          <MessageCircle className="w-3.5 h-3.5 text-[#0B0B0B]" />
                        )}
                      </p>
                      <p className="text-[#767676]">
                        {ord.customerName} · {ord.district}
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="font-semibold">{formatBDT(ord.total)}</p>
                      <p className="text-[#5C5C5C]">{ord.orderStatus}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Low Stock Alerts & Quick Actions */}
          <div className="lg:col-span-5 border border-[#E5E5E5] bg-white p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
              <h3 className="text-xs tracking-[0.2em] uppercase font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Low Stock Alerts (≤ 5)
              </h3>
              <button
                type="button"
                onClick={() => onSelectSection('inventory')}
                className="text-xs underline underline-offset-4"
              >
                Inventory
              </button>
            </div>

            {stats.lowStockProducts.length === 0 ? (
              <p className="text-sm text-[#767676] py-6 flex items-center gap-2">
                <Package className="w-4 h-4" />
                All catalog items are stocked above threshold.
              </p>
            ) : (
              <div className="divide-y divide-[#E5E5E5]">
                {stats.lowStockProducts.map((p) => (
                  <div key={p.id} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-medium">{p.name}</p>
                      <p className="text-[#767676]">SKU: {p.sku}</p>
                    </div>
                    <span className="px-2 py-1 bg-[#0B0B0B] text-white tabular-nums font-semibold">
                      {p.stock} left
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
