# ORZEN — Security & Access Control Specification

## Roles
- **Primary Super Admin**: Authenticated user with verified email `mdnipu78@gmail.com`.
- **Admin (`isAdmin`)**: Primary Super Admin OR user whose UID exists in `/admins/{uid}` with `role in ['admin', 'super_admin']`.
- **Customer (`isSignedIn`)**: Authenticated Firebase user (Email/Password or Google Sign-In).
- **Guest**: Unauthenticated storefront visitor (allowed to browse catalog, create validated `Pending` orders, create non-PII `orderTracking` lookup docs alongside orders, lookup a single exact `orderTracking/{orderNumber_phoneLast4}` document by key, submit `pending` reviews, and subscribe to newsletter).

## Key Security Guarantees
1. **No PII Enumeration**:
   - `/orders` `get`/`list` is strictly restricted to Admins and the owning signed-in customer (`resource.data.customerId == request.auth.uid`).
   - `/customers` `list` is Admin-only; `get`/`write` is owner or Admin.
   - `/orderTracking/{trackingKey}` disables `list` completely (`allow list: if false`) and stores zero street addresses, zero emails, and zero full phone numbers, allowing exact `get` lookup only when knowing `orderNumber` + last 4 digits of phone.
2. **No Client-Forged Payment or Order Approval**:
   - Client-created orders MUST start with `orderStatus == 'Pending'`, `paymentStatus in ['Pending', 'Verification Pending']`, and `stockDeducted == false`.
   - Only Admins (or Firebase Cloud Functions using Admin SDK) can transition orders to `Confirmed`, `Processing`, `Shipped`, `Delivered`, or `Paid`.
3. **No Secret Keys in Client Config**:
   - `/websiteSettings` stores only public storefront configuration and instructions; bKash/Nagad app secrets live exclusively in Cloud Functions environment secrets.
4. **Inventory Integrity**:
   - `/products` writes are Admin-only (plus transactional Admin SDK Cloud Function updates).
   - Admin order confirmation deducts inventory atomically in Firestore transactions and marks `stockDeducted: true` so double-deduction cannot occur.
