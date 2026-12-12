import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  MessageCircle,
  Printer,
  Star,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  deleteDoc,
  doc,
  runTransaction,
  updateDoc,
} from 'firebase/firestore';
import {
  COURIER_PARTNERS,
  buildCourierBookingCopyText,
  buildCustomerCourierWhatsAppUrl,
  getCourierPartner,
  resolveCourierTrackingUrl,
} from '../../lib/couriers';
import { db } from '../../lib/firebase';
import { formatBDT } from '../../lib/i18n';
import {
  CustomerProfile,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductReview,
  ShippingSettings,
  WebsiteSettings,
} from '../../types/store';

interface AdminOrdersCustomersProps {
  section: 'orders' | 'whatsapp-orders' | 'customers' | 'reviews';
  orders: Order[];
  products: Product[];
  customers: CustomerProfile[];
  reviews: ProductReview[];
  shippingSettings?: ShippingSettings;
  websiteSettings?: WebsiteSettings;
  onRefresh: () => Promise<void>;
}

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const PAYMENT_STATUSES: PaymentStatus[] = [
  'Pending',
  'Verification Pending',
  'Paid',
  'Failed',
  'Refunded',
];

export const AdminOrdersCustomers: React.FC<AdminOrdersCustomersProps> = ({
  section,
  orders,
  products,
  customers,
  reviews,
  shippingSettings,
  websiteSettings,
  onRefresh,
}) => {
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [dispatchOrder, setDispatchOrder] = useState<Order | null>(null);
  const [courierCode, setCourierCode] = useState<string>('steadfast');
  const [customCourierName, setCustomCourierName] = useState<string>('');
  const [courierTrackingId, setCourierTrackingId] = useState<string>('');
  const [courierTrackingUrl, setCourierTrackingUrl] = useState<string>('');
  const [courierNote, setCourierNote] = useState<string>('');
  const [markShipped, setMarkShipped] = useState<boolean>(true);
  const [copiedParcel, setCopiedParcel] = useState<boolean>(false);
  const [savingDispatch, setSavingDispatch] = useState<boolean>(false);
  const [dispatchNotice, setDispatchNotice] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [txError, setTxError] = useState<string | null>(null);

  const availableCouriers = useMemo(() => {
    const enabled = shippingSettings?.enabledCouriers;
    if (!enabled || enabled.length === 0) return COURIER_PARTNERS;
    const filtered = COURIER_PARTNERS.filter(
      (c) => enabled.includes(c.id) || c.id === 'custom'
    );
    return filtered.length > 0 ? filtered : COURIER_PARTNERS;
  }, [shippingSettings]);

  const openDispatchModal = (ord: Order) => {
    const defaultCode =
      ord.courierCode ||
      shippingSettings?.defaultCourier ||
      availableCouriers[0]?.id ||
      'steadfast';
    const knownPartner = getCourierPartner(defaultCode);
    setDispatchOrder(ord);
    setCourierCode(knownPartner ? defaultCode : 'custom');
    setCustomCourierName(
      !knownPartner ? ord.courierName || '' : defaultCode === 'custom' ? ord.courierName || '' : ''
    );
    setCourierTrackingId(ord.courierTrackingId || '');
    setCourierTrackingUrl(ord.courierTrackingUrl || '');
    setCourierNote(ord.courierNote || '');
    setMarkShipped(['Pending', 'Confirmed', 'Processing'].includes(ord.orderStatus));
    setCopiedParcel(false);
    setDispatchNotice(null);
    setTxError(null);
  };

  const handleCopyParcelInfo = async (ord: Order) => {
    const text = buildCourierBookingCopyText(ord);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedParcel(true);
      window.setTimeout(() => setCopiedParcel(false), 2500);
    } catch {
      setDispatchNotice(text);
    }
  };

  const handleSaveCourierDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatchOrder) return;
    setSavingDispatch(true);
    setTxError(null);
    setDispatchNotice(null);

    const partner = getCourierPartner(courierCode);
    const resolvedName =
      courierCode === 'custom'
        ? customCourierName.trim() || 'Courier Partner'
        : partner?.name || 'Courier Partner';
    const trimmedTrackingId = courierTrackingId.trim();
    const resolvedUrl = resolveCourierTrackingUrl(
      courierCode,
      trimmedTrackingId,
      courierTrackingUrl
    );
    const nextOrderStatus: OrderStatus = markShipped
      ? 'Shipped'
      : dispatchOrder.orderStatus;

    try {
      const shouldDeductStock =
        !dispatchOrder.stockDeducted &&
        ['Confirmed', 'Processing', 'Shipped', 'Delivered'].includes(nextOrderStatus);

      const dispatchedAt = dispatchOrder.courierDispatchedAt || new Date().toISOString();

      await runTransaction(db, async (tx) => {
        const orderRef = doc(db, 'orders', dispatchOrder.id);
        const orderSnap = await tx.get(orderRef);
        if (!orderSnap.exists()) throw new Error('Order not found');
        const liveOrder = orderSnap.data() as Order;

        let deductedNow = Boolean(liveOrder.stockDeducted);
        if (shouldDeductStock && !liveOrder.stockDeducted) {
          for (const item of liveOrder.items) {
            if (!item.productId) continue;
            const prodRef = doc(db, 'products', item.productId);
            const prodSnap = await tx.get(prodRef);
            if (prodSnap.exists()) {
              const pData = prodSnap.data() as Product;
              const nextStock = Math.max(0, (pData.stock || 0) - item.quantity);
              tx.update(prodRef, {
                stock: nextStock,
                salesCount: (pData.salesCount || 0) + item.quantity,
                updatedAt: new Date().toISOString(),
              });
            }
          }
          deductedNow = true;
        }

        const now = new Date().toISOString();
        tx.update(orderRef, {
          courierCode,
          courierName: resolvedName,
          courierTrackingId: trimmedTrackingId,
          courierTrackingUrl: resolvedUrl,
          courierNote: courierNote.trim(),
          courierDispatchedAt: dispatchedAt,
          orderStatus: nextOrderStatus,
          stockDeducted: deductedNow,
          updatedAt: now,
        });

        if (liveOrder.trackingKey) {
          tx.set(
            doc(db, 'orderTracking', liveOrder.trackingKey),
            {
              courierCode,
              courierName: resolvedName,
              courierTrackingId: trimmedTrackingId,
              courierTrackingUrl: resolvedUrl,
              courierDispatchedAt: dispatchedAt,
              orderStatus: nextOrderStatus,
              updatedAt: now,
            },
            { merge: true }
          );
        }
      });

      setDispatchOrder({
        ...dispatchOrder,
        courierCode,
        courierName: resolvedName,
        courierTrackingId: trimmedTrackingId,
        courierTrackingUrl: resolvedUrl,
        courierNote: courierNote.trim(),
        courierDispatchedAt: dispatchedAt,
        orderStatus: nextOrderStatus,
      });
      setDispatchNotice(
        `Saved! ${resolvedName}${trimmedTrackingId ? ` (CN: ${trimmedTrackingId})` : ''} updated.`
      );
      await onRefresh();
    } catch (err) {
      setTxError(err instanceof Error ? err.message : 'Unable to save courier dispatch.');
    } finally {
      setSavingDispatch(false);
    }
  };

  const visibleOrders = useMemo(() => {
    const base =
      section === 'whatsapp-orders'
        ? orders.filter((o) => o.orderChannel === 'whatsapp')
        : orders;
    if (statusFilter === 'ALL') return base;
    return base.filter((o) => o.orderStatus === statusFilter);
  }, [orders, section, statusFilter]);

  const customerSummaries = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        email: string;
        phone: string;
        district: string;
        orders: number;
        spent: number;
        registered: boolean;
      }
    >();

    customers.forEach((c) => {
      map.set(c.email || c.uid, {
        name: c.displayName || 'Customer',
        email: c.email,
        phone: c.phone || '—',
        district: c.district || '—',
        orders: 0,
        spent: 0,
        registered: true,
      });
    });

    orders.forEach((o) => {
      const key = o.email || o.phone;
      const existing = map.get(key) || {
        name: o.customerName,
        email: o.email || 'Guest Checkout',
        phone: o.phone,
        district: o.district,
        orders: 0,
        spent: 0,
        registered: Boolean(o.customerId),
      };
      existing.orders += 1;
      if (o.orderStatus !== 'Cancelled') {
        existing.spent += o.total || 0;
      }
      map.set(key, existing);
    });

    return Array.from(map.values()).sort((a, b) => b.spent - a.spent);
  }, [customers, orders]);

  const handleOrderStatusUpdate = async (order: Order, nextStatus: OrderStatus) => {
    setTxError(null);
    setUpdatingId(order.id);
    try {
      const shouldDeductStock =
        !order.stockDeducted &&
        ['Confirmed', 'Processing', 'Shipped', 'Delivered'].includes(nextStatus);

      await runTransaction(db, async (tx) => {
        const orderRef = doc(db, 'orders', order.id);
        const orderSnap = await tx.get(orderRef);
        if (!orderSnap.exists()) throw new Error('Order not found');
        const liveOrder = orderSnap.data() as Order;

        let deductedNow = Boolean(liveOrder.stockDeducted);

        if (shouldDeductStock && !liveOrder.stockDeducted) {
          for (const item of liveOrder.items) {
            if (!item.productId) continue;
            const prodRef = doc(db, 'products', item.productId);
            const prodSnap = await tx.get(prodRef);
            if (prodSnap.exists()) {
              const pData = prodSnap.data() as Product;
              const nextStock = Math.max(0, (pData.stock || 0) - item.quantity);
              tx.update(prodRef, {
                stock: nextStock,
                salesCount: (pData.salesCount || 0) + item.quantity,
                updatedAt: new Date().toISOString(),
              });
            }
          }
          deductedNow = true;
        }

        const now = new Date().toISOString();
        tx.update(orderRef, {
          orderStatus: nextStatus,
          stockDeducted: deductedNow,
          updatedAt: now,
        });

        if (liveOrder.trackingKey) {
          tx.set(
            doc(db, 'orderTracking', liveOrder.trackingKey),
            {
              orderStatus: nextStatus,
              updatedAt: now,
            },
            { merge: true }
          );
        }
      });

      await onRefresh();
    } catch (err) {
      setTxError(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handlePaymentStatusUpdate = async (order: Order, nextPayStatus: PaymentStatus) => {
    setTxError(null);
    setUpdatingId(order.id);
    try {
      const now = new Date().toISOString();
      await updateDoc(doc(db, 'orders', order.id), {
        paymentStatus: nextPayStatus,
        updatedAt: now,
      });
      if (order.trackingKey) {
        await updateDoc(doc(db, 'orderTracking', order.trackingKey), {
          paymentStatus: nextPayStatus,
          updatedAt: now,
        });
      }
      await onRefresh();
    } catch (err) {
      setTxError(err instanceof Error ? err.message : 'Payment status update failed.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleReviewStatus = async (review: ProductReview, status: 'approved' | 'hidden') => {
    setTxError(null);
    try {
      await updateDoc(doc(db, 'reviews', review.id), { status });
      const prod = products.find((p) => p.id === review.productId);
      if (prod) {
        const approvedForProd = reviews.filter(
          (r) =>
            r.productId === prod.id &&
            (r.id === review.id ? status === 'approved' : r.status === 'approved')
        );
        const avg =
          approvedForProd.length > 0
            ? approvedForProd.reduce((s, r) => s + r.rating, 0) / approvedForProd.length
            : prod.rating;
        await updateDoc(doc(db, 'products', prod.id), {
          rating: Number(avg.toFixed(1)),
          reviewCount: approvedForProd.length,
        });
      }
      await onRefresh();
    } catch (err) {
      setTxError(err instanceof Error ? err.message : 'Failed to update review.');
    }
  };

  const handleDeleteReview = async (id: string) => {
    setTxError(null);
    try {
      await deleteDoc(doc(db, 'reviews', id));
      await onRefresh();
    } catch (err) {
      setTxError(err instanceof Error ? err.message : 'Failed to delete review.');
    }
  };

  if (section === 'customers') {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-3 md:hidden">
          {customerSummaries.length === 0 ? (
            <div className="rounded-2xl border border-[#E4DCD4] bg-[#FFFDF9] p-8 text-center text-sm text-[#6E5B59]">
              No customer records yet.
            </div>
          ) : (
            customerSummaries.map((c, idx) => (
              <div
                key={`cust-mob-${idx}`}
                className="rounded-2xl border border-[#E4DCD4] bg-[#FFFDF9] p-4 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-[#28090D] truncate">{c.name}</p>
                    <p className="text-xs text-[#6E5B59] truncate">{c.email}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-lg bg-[#EFE9E2] text-[10px] uppercase text-[#28090D] shrink-0">
                    {c.registered ? 'Registered' : 'Guest'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#6E5B59] pt-1">
                  <span>{c.phone} · {c.district}</span>
                  <span className="font-semibold text-[#28090D] tabular-nums">
                    {c.orders} orders · {formatBDT(c.spent)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="hidden md:block border border-[#E4DCD4] rounded-2xl bg-[#FFFDF9] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E4DCD4] bg-[#EFE9E2]/70 text-[11px] tracking-[0.18em] uppercase text-[#6E5B59]">
                <th className="p-4">Customer</th>
                <th className="p-4">Phone</th>
                <th className="p-4">District</th>
                <th className="p-4">Type</th>
                <th className="p-4">Orders</th>
                <th className="p-4">Total Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DCD4] text-sm">
              {customerSummaries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-[#6E5B59]">
                    No customer records yet.
                  </td>
                </tr>
              ) : (
                customerSummaries.map((c, idx) => (
                  <tr key={idx}>
                    <td className="p-4">
                      <p className="font-medium text-[#28090D]">{c.name}</p>
                      <p className="text-xs text-[#6E5B59]">{c.email}</p>
                    </td>
                    <td className="p-4 text-xs tabular-nums">{c.phone}</td>
                    <td className="p-4 text-xs">{c.district}</td>
                    <td className="p-4 text-xs uppercase">
                      {c.registered ? 'Registered' : 'Guest'}
                    </td>
                    <td className="p-4 text-xs tabular-nums">{c.orders}</td>
                    <td className="p-4 text-xs font-semibold text-[#28090D] tabular-nums">
                      {formatBDT(c.spent)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (section === 'reviews') {
    return (
      <div className="space-y-4">
        {reviews.length === 0 ? (
          <div className="rounded-2xl border border-[#E4DCD4] bg-[#FFFDF9] p-8 text-sm text-[#6E5B59]">
            No customer reviews submitted yet.
          </div>
        ) : (
          reviews.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border border-[#E4DCD4] bg-[#FFFDF9] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs font-semibold text-[#28090D]">{r.customerName}</span>
                  <span className="text-xs text-[#6E5B59]">{r.productName}</span>
                  <span className="px-2 py-0.5 rounded-lg border border-[#E4DCD4] bg-[#EFE9E2]/60 text-[10px] uppercase tracking-[0.14em] text-[#28090D]">
                    {r.status}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < r.rating ? 'fill-[#28090D] text-[#28090D]' : 'text-[#D4C8BC]'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-sm text-[#3D2E2C]">{r.comment}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleReviewStatus(r, 'approved')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#28090D] text-white text-xs hover:bg-[#3D1117]"
                >
                  <Check className="w-3.5 h-3.5" />
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => handleReviewStatus(r, 'hidden')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#E4DCD4] text-[#28090D] text-xs hover:border-[#28090D]"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  Hide
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteReview(r.id)}
                  className="p-1.5 rounded-xl border border-[#E4DCD4] text-red-600 hover:border-red-600"
                  aria-label="Delete review"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {['ALL', ...ORDER_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs border tracking-[0.14em] uppercase transition-colors ${
                statusFilter === st
                  ? 'bg-[#28090D] text-white border-[#28090D]'
                  : 'bg-[#FFFDF9] text-[#554341] border-[#E4DCD4] hover:border-[#28090D]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <span className="text-xs text-[#6E5B59] tabular-nums">
          Showing {visibleOrders.length} {section === 'whatsapp-orders' ? 'WhatsApp' : ''} orders
        </span>
      </div>

      {txError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {txError}
        </div>
      )}

      {/* Mobile Order Cards for Android Chrome */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {visibleOrders.length === 0 ? (
          <div className="rounded-2xl border border-[#E4DCD4] bg-[#FFFDF9] p-8 text-center text-sm text-[#6E5B59]">
            No orders in this view.
          </div>
        ) : (
          visibleOrders.map((ord) => (
            <div
              key={`mob-ord-${ord.id}`}
              className="rounded-2xl border border-[#E4DCD4] bg-[#FFFDF9] p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm text-[#28090D] tabular-nums flex items-center gap-1.5">
                    {ord.orderNumber}
                    {ord.orderChannel === 'whatsapp' && (
                      <MessageCircle className="w-3.5 h-3.5 text-[#4E161D]" />
                    )}
                  </p>
                  <p className="text-xs text-[#6E5B59]">
                    {ord.customerName} · {ord.phone}
                  </p>
                  <p className="text-[11px] text-[#6E5B59]">
                    {ord.district} · {new Date(ord.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <p className="font-semibold text-sm text-[#28090D] tabular-nums">
                  {formatBDT(ord.total)}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  disabled={updatingId === ord.id}
                  value={ord.orderStatus}
                  onChange={(e) =>
                    handleOrderStatusUpdate(ord, e.target.value as OrderStatus)
                  }
                  className="px-2.5 py-2 rounded-xl border border-[#28090D] bg-[#FFFDF9] text-xs font-medium text-[#28090D]"
                >
                  {ORDER_STATUSES.map((os) => (
                    <option key={os} value={os}>
                      {os}
                    </option>
                  ))}
                </select>
                <select
                  disabled={updatingId === ord.id}
                  value={ord.paymentStatus}
                  onChange={(e) =>
                    handlePaymentStatusUpdate(ord, e.target.value as PaymentStatus)
                  }
                  className="px-2.5 py-2 rounded-xl border border-[#E4DCD4] bg-[#FFFDF9] text-xs text-[#28090D]"
                >
                  {PAYMENT_STATUSES.map((ps) => (
                    <option key={ps} value={ps}>
                      {ps}
                    </option>
                  ))}
                </select>
              </div>

              {(ord.courierName || ord.courierTrackingId) && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#EFE9E2] text-[11px] text-[#28090D]">
                  <span className="inline-flex items-center gap-1.5 font-medium truncate">
                    <Truck className="w-3.5 h-3.5 shrink-0" />
                    {ord.courierName || 'Courier'}
                    {ord.courierTrackingId ? ` · ${ord.courierTrackingId}` : ''}
                  </span>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => openDispatchModal(ord)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#28090D] text-white text-xs font-medium hover:bg-[#3D1117]"
                >
                  <Truck className="w-3.5 h-3.5" />
                  Courier
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(ord)}
                  className="px-3.5 py-2 rounded-xl border border-[#E4DCD4] text-xs font-medium text-[#28090D] inline-flex items-center gap-1 hover:border-[#28090D]"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Invoice
                </button>
                <a
                  href={`https://wa.me/88${ord.phone.replace(/\D/g, '').replace(/^88/, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-xl border border-[#E4DCD4] text-[#28090D] text-xs font-medium inline-flex items-center gap-1 hover:border-[#28090D]"
                  aria-label="WhatsApp customer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="hidden md:block border border-[#E4DCD4] rounded-2xl bg-[#FFFDF9] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E4DCD4] bg-[#EFE9E2]/70 text-[11px] tracking-[0.18em] uppercase text-[#6E5B59]">
              <th className="p-4">Order</th>
              <th className="p-4">Customer & Location</th>
              <th className="p-4">Total</th>
              <th className="p-4">Payment</th>
              <th className="p-4">Order Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4DCD4] text-xs">
            {visibleOrders.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-[#6E5B59] text-sm">
                  No orders in this view.
                </td>
              </tr>
            ) : (
              visibleOrders.map((ord) => (
                <tr key={ord.id}>
                  <td className="p-4">
                    <p className="font-semibold text-[#28090D] tabular-nums flex items-center gap-1.5">
                      {ord.orderNumber}
                      {ord.orderChannel === 'whatsapp' && (
                        <MessageCircle className="w-3.5 h-3.5 text-[#4E161D]" />
                      )}
                    </p>
                    <p className="text-[#6E5B59]">
                      {new Date(ord.createdAt).toLocaleDateString()}
                    </p>
                  </td>
                  <td className="p-4">
                    <p className="font-medium text-[#28090D]">{ord.customerName}</p>
                    <p className="text-[#6E5B59]">
                      {ord.phone} · {ord.district}
                    </p>
                  </td>
                  <td className="p-4 font-semibold text-[#28090D] tabular-nums">{formatBDT(ord.total)}</td>
                  <td className="p-4">
                    <div className="space-y-1">
                      <span className="block font-medium text-[#28090D]">
                        {ord.paymentMethod}
                        {ord.transactionId ? ` (${ord.transactionId})` : ''}
                      </span>
                      <select
                        disabled={updatingId === ord.id}
                        value={ord.paymentStatus}
                        onChange={(e) =>
                          handlePaymentStatusUpdate(ord, e.target.value as PaymentStatus)
                        }
                        className="px-2 py-1 rounded-lg border border-[#E4DCD4] bg-[#FFFDF9] text-[11px]"
                      >
                        {PAYMENT_STATUSES.map((ps) => (
                          <option key={ps} value={ps}>
                            {ps}
                          </option>
                        ))}
                      </select>
                    </div>
                  </td>
                  <td className="p-4">
                    <select
                      disabled={updatingId === ord.id}
                      value={ord.orderStatus}
                      onChange={(e) =>
                        handleOrderStatusUpdate(ord, e.target.value as OrderStatus)
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-[#28090D] bg-[#FFFDF9] text-xs font-medium text-[#28090D]"
                    >
                      {ORDER_STATUSES.map((os) => (
                        <option key={os} value={os}>
                          {os}
                        </option>
                      ))}
                    </select>
                    {ord.courierName && (
                      <p className="text-[11px] text-[#28090D] font-medium mt-1 flex items-center gap-1">
                        <Truck className="w-3 h-3" />
                        {ord.courierName}
                        {ord.courierTrackingId ? ` (${ord.courierTrackingId})` : ''}
                      </p>
                    )}
                    {ord.stockDeducted && (
                      <p className="text-[10px] text-[#6E5B59] mt-0.5">Stock synced</p>
                    )}
                  </td>
                  <td className="p-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openDispatchModal(ord)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#28090D] text-white text-xs hover:bg-[#3D1117]"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        Courier
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(ord)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#E4DCD4] text-[#28090D] hover:border-[#28090D]"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Invoice
                      </button>
                      <a
                        href={`https://wa.me/88${ord.phone.replace(/\D/g, '').replace(/^88/, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-xl border border-[#E4DCD4] text-[#28090D] hover:border-[#28090D]"
                        title="Chat on WhatsApp"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Courier Dispatch Modal */}
      {dispatchOrder && (() => {
        const partner = getCourierPartner(courierCode);
        const currentCourierName =
          courierCode === 'custom'
            ? customCourierName.trim() || 'Courier Partner'
            : partner?.name || 'Courier Partner';
        const previewLiveUrl = resolveCourierTrackingUrl(
          courierCode,
          courierTrackingId,
          courierTrackingUrl
        );
        const codCollect =
          dispatchOrder.paymentStatus === 'Paid'
            ? 0
            : Math.max(0, Math.round(dispatchOrder.total || 0));

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#23070A]/65">
            <div className="bg-[#FFFDF9] border border-[#E4DCD4] rounded-3xl max-w-xl w-full p-6 sm:p-7 space-y-5 max-h-[92vh] overflow-y-auto shadow-xl">
              <div className="flex items-start justify-between border-b border-[#E4DCD4] pb-4">
                <div>
                  <p className="text-[11px] tracking-[0.2em] uppercase text-[#6E5B59]">
                    COURIER DISPATCH · {dispatchOrder.orderNumber}
                  </p>
                  <h3 className="font-editorial text-2xl font-medium text-[#28090D] mt-0.5">
                    {dispatchOrder.customerName}
                  </h3>
                  <p className="text-xs text-[#6E5B59]">
                    {dispatchOrder.phone} · {dispatchOrder.area ? `${dispatchOrder.area}, ` : ''}
                    {dispatchOrder.district} · Collect:{' '}
                    <span className="font-semibold text-[#28090D]">{formatBDT(codCollect)}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDispatchOrder(null)}
                  className="p-2 rounded-xl border border-[#E4DCD4] text-[#28090D]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Quick Parcel Booking Helper */}
              <div className="rounded-2xl bg-[#EFE9E2] border border-[#E4DCD4] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#28090D]">
                    Step 1: পার্সেল বুকিং (Steadfast / Pathao / RedX)
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyParcelInfo(dispatchOrder)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#28090D] text-white text-xs font-medium hover:bg-[#3D1117]"
                  >
                    {copiedParcel ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Copied Parcel Info!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Name, Address & COD
                      </>
                    )}
                  </button>
                  {partner?.portalUrl && (
                    <a
                      href={partner.portalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#28090D] bg-[#FFFDF9] text-[#28090D] text-xs font-medium"
                    >
                      Open {partner.name}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>

              {/* Step 2: Save Tracking / CN */}
              <form onSubmit={handleSaveCourierDispatch} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#28090D] mb-1">
                    Courier Partner (কুরিয়ার বেছে নিন)
                  </label>
                  <select
                    value={courierCode}
                    onChange={(e) => setCourierCode(e.target.value)}
                    className="w-full px-3 py-2.5 border border-[#E4DCD4] rounded-xl text-sm bg-[#FFFDF9]"
                  >
                    {availableCouriers.map((cp) => (
                      <option key={cp.id} value={cp.id}>
                        {cp.name} ({cp.nameBn})
                      </option>
                    ))}
                  </select>
                </div>

                {courierCode === 'custom' && (
                  <div>
                    <label className="block text-xs font-medium text-[#28090D] mb-1">Courier Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Paperfly / eCourier / Janani"
                      value={customCourierName}
                      onChange={(e) => setCustomCourierName(e.target.value)}
                      className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#28090D] mb-1">
                    Consignment / Tracking ID (রসিদ বা CN নম্বর)
                  </label>
                  <input
                    type="text"
                    placeholder={partner?.trackingHint || 'Enter CN / Tracking ID'}
                    value={courierTrackingId}
                    onChange={(e) => setCourierTrackingId(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#28090D] mb-1">
                    Custom Tracking Link (ঐচ্ছিক — খালি রাখলে অটো তৈরি হবে)
                  </label>
                  <input
                    type="url"
                    placeholder={previewLiveUrl || 'https://...'}
                    value={courierTrackingUrl}
                    onChange={(e) => setCourierTrackingUrl(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#28090D] mb-1">
                    Internal Dispatch / Rider Note (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Hub Mirpur 12 · Handed over 5 PM"
                    value={courierNote}
                    onChange={(e) => setCourierNote(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-xs"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-[#28090D]">
                  <input
                    type="checkbox"
                    checked={markShipped}
                    onChange={(e) => setMarkShipped(e.target.checked)}
                  />
                  Mark Order Status as &quot;Shipped&quot; &amp; sync stock inventory
                </label>

                {dispatchNotice && (
                  <p className="text-xs text-[#28090D] bg-[#EFE9E2] border border-[#E4DCD4] rounded-xl p-3 font-medium whitespace-pre-wrap">
                    {dispatchNotice}
                  </p>
                )}
                {txError && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                    {txError}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={savingDispatch}
                    className="flex-1 min-w-[160px] py-3 rounded-xl bg-[#28090D] text-white text-xs tracking-[0.16em] uppercase font-semibold hover:bg-[#3D1117] disabled:opacity-50"
                  >
                    {savingDispatch ? 'Saving...' : 'Save Courier Dispatch'}
                  </button>
                  <a
                    href={buildCustomerCourierWhatsAppUrl(
                      dispatchOrder,
                      currentCourierName,
                      courierTrackingId.trim(),
                      previewLiveUrl
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-[#28090D] text-[#28090D] text-xs font-semibold"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Send WhatsApp Tracking
                  </a>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* Printable Invoice / Shipping Label Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#23070A]/60">
          <div className="bg-[#FFFDF9] border border-[#E4DCD4] rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-start justify-between border-b border-[#E4DCD4] pb-4">
              <div>
                <p className="text-[11px] tracking-[0.24em] uppercase text-[#6E5B59]">
                  ORZEN — ORDER INVOICE & PARCEL SLIP
                </p>
                <h3 className="font-editorial text-2xl font-medium text-[#28090D] mt-1">
                  {selectedOrder.orderNumber}
                </h3>
                <p className="text-[11px] text-[#554341] mt-1">
                  From: {websiteSettings?.brandName || 'ORZEN'} ·{' '}
                  {websiteSettings?.supportPhone || '01973974335'} ·{' '}
                  {websiteSettings?.storeAddress ||
                    'Adhunik Tower, Block Dha, Pallabi, Mirpur 12, Dhaka'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openDispatchModal(selectedOrder)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#28090D] text-white text-xs hover:bg-[#3D1117]"
                >
                  <Truck className="w-3.5 h-3.5" />
                  Courier
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#28090D] text-[#28090D] text-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="p-1.5 rounded-xl border border-[#E4DCD4] text-[#28090D]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#EFE9E2] p-4 rounded-2xl border border-[#E4DCD4]">
              <div className="space-y-1">
                <p className="font-semibold uppercase tracking-[0.14em] text-[#28090D]">Deliver To</p>
                <p>{selectedOrder.customerName}</p>
                <p>{selectedOrder.phone}</p>
                <p>
                  {selectedOrder.address}, {selectedOrder.area}, {selectedOrder.district}
                </p>
                {selectedOrder.notes && <p className="italic">Note: {selectedOrder.notes}</p>}
              </div>
              <div className="space-y-1">
                <p className="font-semibold uppercase tracking-[0.14em] text-[#28090D]">Payment & Courier</p>
                <p>Channel: {selectedOrder.orderChannel.toUpperCase()}</p>
                <p>
                  Method: {selectedOrder.paymentMethod} ({selectedOrder.paymentStatus})
                </p>
                <p className="font-semibold text-[#28090D]">
                  COD Payable:{' '}
                  {selectedOrder.paymentStatus === 'Paid'
                    ? '৳0 (Paid)'
                    : formatBDT(selectedOrder.total)}
                </p>
                {selectedOrder.courierName && (
                  <p>
                    Courier: {selectedOrder.courierName}
                    {selectedOrder.courierTrackingId
                      ? ` · CN: ${selectedOrder.courierTrackingId}`
                      : ''}
                  </p>
                )}
                {selectedOrder.senderNumber && <p>Sender: {selectedOrder.senderNumber}</p>}
                {selectedOrder.transactionId && <p>TrxID: {selectedOrder.transactionId}</p>}
                <p>Order Status: {selectedOrder.orderStatus}</p>
              </div>
            </div>

            <div className="divide-y divide-[#E4DCD4] border-t border-b border-[#E4DCD4] text-xs">
              {selectedOrder.items.map((item, idx) => (
                <div key={idx} className="py-3 flex justify-between">
                  <div>
                    <p className="font-medium text-[#28090D]">{item.name}</p>
                    <p className="text-[#6E5B59]">
                      SKU: {item.sku} · {item.size} / {item.color} × {item.quantity}
                    </p>
                  </div>
                  <p className="font-semibold text-[#28090D] tabular-nums">
                    {formatBDT(item.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>

            <div className="text-xs space-y-1.5 tabular-nums max-w-xs ml-auto">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatBDT(selectedOrder.subtotal)}</span>
              </div>
              {selectedOrder.discountAmount > 0 && (
                <div className="flex justify-between">
                  <span>Discount ({selectedOrder.couponCode})</span>
                  <span>-{formatBDT(selectedOrder.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Delivery</span>
                <span>{formatBDT(selectedOrder.deliveryCharge)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#28090D] text-sm font-semibold text-[#28090D]">
                <span>Total</span>
                <span>{formatBDT(selectedOrder.total)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
