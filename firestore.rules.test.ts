/**
 * Firestore Security Rules Verification Matrix for ORZEN
 * Designed for use with @firebase/rules-unit-testing against Firestore Emulator.
 */
export const ORZEN_SECURITY_CASES = [
  {
    name: 'Public catalog read allowed, non-admin product write denied',
    collection: 'products',
    expectedPublicRead: true,
    expectedGuestWrite: false,
    expectedAdminWrite: true,
  },
  {
    name: 'Guest checkout order creation allowed only in Pending status',
    collection: 'orders',
    expectedPublicRead: false,
    expectedGuestCreatePending: true,
    expectedGuestCreatePaid: false,
    expectedGuestList: false,
  },
  {
    name: 'Order tracking allows exact document get by trackingKey, denies list',
    collection: 'orderTracking',
    expectedExactGet: true,
    expectedList: false,
    expectedGuestUpdate: false,
  },
  {
    name: 'Customer profile & cart strictly scoped to owner or admin',
    collection: 'customers',
    expectedOwnerReadWrite: true,
    expectedOtherUserRead: false,
  },
  {
    name: 'Reviews enforce rating 1..5 and pending status for public submitters',
    collection: 'reviews',
    expectedApprovedPublicRead: true,
    expectedGuestCreatePending: true,
    expectedGuestCreateApproved: false,
  },
];
