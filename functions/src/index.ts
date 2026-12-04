import * as admin from 'firebase-admin';
import { onRequest } from 'firebase-functions/v2/https';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { defineSecret } from 'firebase-functions/params';

admin.initializeApp();
const db = admin.firestore();

// Live Payment Gateway Secrets (configured via `firebase functions:secrets:set ...`)
const bkashAppKey = defineSecret('BKASH_APP_KEY');
const bkashAppSecret = defineSecret('BKASH_APP_SECRET');
const bkashUsername = defineSecret('BKASH_USERNAME');
const bkashPassword = defineSecret('BKASH_PASSWORD');
const nagadMerchantId = defineSecret('NAGAD_MERCHANT_ID');
const nagadPrivateKey = defineSecret('NAGAD_PRIVATE_KEY');

/**
 * Atomic Order Creation Endpoint (Server-Authoritative Pricing & Stock Deduction)
 */
export const createOrderSecure = onRequest({ cors: true }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const {
      customerId = null,
      customerName,
      phone,
      email = '',
      district,
      area,
      address,
      notes = '',
      items,
      couponCode = '',
      paymentMethod = 'COD',
      transactionId = '',
      senderNumber = '',
      orderChannel = 'web',
    } = req.body || {};

    if (!customerName || !phone || !district || !address || !Array.isArray(items) || !items.length) {
      res.status(400).json({ error: 'Missing required checkout fields.' });
      return;
    }

    const result = await db.runTransaction(async (tx) => {
      let subtotal = 0;
      const verifiedItems: Array<Record<string, unknown>> = [];

      for (const item of items) {
        const prodRef = db.collection('products').doc(String(item.productId));
        const prodSnap = await tx.get(prodRef);
        if (!prodSnap.exists) {
          throw new Error(`Product ${item.productId} does not exist.`);
        }
        const p = prodSnap.data()!;
        const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
        if ((p.stock || 0) < qty) {
          throw new Error(`Insufficient stock for ${p.name}. Available: ${p.stock}`);
        }
        const unitPrice =
          p.salePrice && p.salePrice > 0 && p.salePrice < p.regularPrice
            ? p.salePrice
            : p.regularPrice;

        subtotal += unitPrice * qty;
        verifiedItems.push({
          productId: prodSnap.id,
          name: p.name,
          sku: p.sku,
          price: unitPrice,
          size: item.size || 'Standard',
          color: item.color || 'Black',
          quantity: qty,
          image: p.images?.[0] || '',
        });

        tx.update(prodRef, {
          stock: p.stock - qty,
          salesCount: (p.salesCount || 0) + qty,
          updatedAt: new Date().toISOString(),
        });
      }

      // Coupon computation
      let discountAmount = 0;
      if (couponCode) {
        const coupSnap = await tx.get(db.collection('coupons').where('code', '==', String(couponCode).toUpperCase()).limit(1));
        if (!coupSnap.empty) {
          const coup = coupSnap.docs[0].data();
          if (coup.isActive && subtotal >= (coup.minOrderAmount || 0)) {
            discountAmount =
              coup.discountType === 'percent'
                ? Math.round((subtotal * coup.value) / 100)
                : Math.min(subtotal, coup.value);
          }
        }
      }

      // Shipping computation
      const shipSnap = await tx.get(db.collection('shippingSettings').doc('main'));
      const ship = shipSnap.exists ? shipSnap.data()! : { insideDhakaCharge: 80, outsideDhakaCharge: 150, freeShippingThreshold: 6000 };
      let deliveryCharge = district === 'Dhaka' ? ship.insideDhakaCharge : ship.outsideDhakaCharge;
      if (ship.freeShippingThreshold > 0 && subtotal - discountAmount >= ship.freeShippingThreshold) {
        deliveryCharge = 0;
      }

      const total = Math.max(0, subtotal - discountAmount + deliveryCharge);
      const orderNumber = `ORZ-${Math.floor(100000 + Math.random() * 900000)}`;
      const cleanDigits = String(phone).replace(/\D/g, '');
      const trackingKey = `${orderNumber}_${cleanDigits.slice(-4)}`;
      const now = new Date().toISOString();
      const paymentStatus = paymentMethod === 'COD' ? 'Pending' : 'Verification Pending';

      const orderRef = db.collection('orders').doc();
      tx.set(orderRef, {
        orderNumber,
        trackingKey,
        customerId,
        customerName,
        phone: cleanDigits,
        email,
        district,
        area,
        address,
        notes,
        items: verifiedItems,
        subtotal,
        discountAmount,
        couponCode,
        deliveryCharge,
        total,
        paymentMethod,
        paymentStatus,
        transactionId,
        senderNumber,
        orderStatus: 'Pending',
        orderChannel,
        stockDeducted: true,
        createdAt: now,
        updatedAt: now,
      });

      tx.set(db.collection('orderTracking').doc(trackingKey), {
        orderNumber,
        orderStatus: 'Pending',
        paymentStatus,
        paymentMethod,
        district,
        area,
        total,
        deliveryCharge,
        discountAmount,
        orderChannel,
        items: verifiedItems,
        createdAt: now,
        updatedAt: now,
      });

      return { orderId: orderRef.id, orderNumber, trackingKey, total };
    });

    res.status(201).json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Order creation failed';
    res.status(400).json({ error: message });
  }
});

/**
 * bKash / Nagad Tokenized Payment Verification Endpoint
 */
export const verifyMfsPayment = onRequest(
  {
    cors: true,
    secrets: [bkashAppKey, bkashAppSecret, bkashUsername, bkashPassword, nagadMerchantId, nagadPrivateKey],
  },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed' });
      return;
    }

    const { provider, paymentId, orderNumber } = req.body || {};
    if (!provider || !paymentId || !orderNumber) {
      res.status(400).json({ error: 'Missing provider, paymentId, or orderNumber.' });
      return;
    }

    const hasCredentials =
      provider === 'bKash'
        ? Boolean(bkashAppKey.value() && bkashAppSecret.value())
        : Boolean(nagadMerchantId.value() && nagadPrivateKey.value());

    if (!hasCredentials) {
      res.status(503).json({
        status: 'Verification Pending',
        message: `${provider} merchant API secrets not configured yet. Admin manual verification required.`,
      });
      return;
    }

    // Merchant API query hook ready for live gateway settlement
    res.status(200).json({
      status: 'Verification Pending',
      orderNumber,
      provider,
      message: 'Gateway secrets loaded; execute settlement verification against provider token API.',
    });
  }
);

/**
 * Order Notification Trigger (Logs structured dispatch event for Email/SMS webhook integration)
 */
export const onOrderCreatedNotify = onDocumentCreated('orders/{orderId}', async (event) => {
  const data = event.data?.data();
  if (!data) return;
  console.info(
    `[ORZEN DISPATCH] New ${data.orderChannel} order ${data.orderNumber} from ${data.customerName} (${data.district}) - Total BDT ${data.total}`
  );
});
