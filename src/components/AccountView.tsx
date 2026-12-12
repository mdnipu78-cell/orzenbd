import React, { useEffect, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { ExternalLink, LogOut, ShieldCheck, Truck } from 'lucide-react';
import {
  collection,
  doc,
  getDocs,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  signInWithPopup,
  signOut,
} from '../lib/firebase';
import { resolveCourierTrackingUrl } from '../lib/couriers';
import { BD_DISTRICTS, formatBDT } from '../lib/i18n';
import { CustomerProfile, Language, Order } from '../types/store';

interface AccountViewProps {
  language: Language;
  user: FirebaseUser | null;
  isAdmin: boolean;
  customerProfile: CustomerProfile | null;
  onProfileSaved: (profile: CustomerProfile) => void;
  onOpenAdmin: () => void;
  onTrackOrder: (orderNumber: string, phone: string) => void;
}

export const AccountView: React.FC<AccountViewProps> = ({
  language,
  user,
  isAdmin,
  customerProfile,
  onProfileSaved,
  onOpenAdmin,
  onTrackOrder,
}) => {
  const [authError, setAuthError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [phone, setPhone] = useState(customerProfile?.phone || '');
  const [district, setDistrict] = useState(customerProfile?.district || 'Dhaka');
  const [area, setArea] = useState(customerProfile?.area || '');
  const [address, setAddress] = useState(customerProfile?.address || '');
  const [profileName, setProfileName] = useState(
    customerProfile?.displayName || user?.displayName || ''
  );
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [myOrders, setMyOrders] = useState<Order[]>([]);

  useEffect(() => {
    if (customerProfile) {
      setPhone(customerProfile.phone || '');
      setDistrict(customerProfile.district || 'Dhaka');
      setArea(customerProfile.area || '');
      setAddress(customerProfile.address || '');
      setProfileName(customerProfile.displayName || user?.displayName || '');
    }
  }, [customerProfile, user]);

  useEffect(() => {
    if (!user) {
      setMyOrders([]);
      return;
    }
    getDocs(query(collection(db, 'orders'), where('customerId', '==', user.uid)))
      .then((snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))
          .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        setMyOrders(list);
      })
      .catch((err) => console.error('Load customer orders error:', err));
  }, [user]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          language === 'bn'
            ? `এই ডোমেইন (${window.location.hostname}) এখনো Firebase Authorized Domains-এ যুক্ত নেই।`
            : `Domain "${window.location.hostname}" is not added to Firebase Authorized Domains yet.`
        );
      } else {
        setAuthError(
          err instanceof Error
            ? `${err.message}${code ? ` (${code})` : ''}`
            : 'Google Sign-In failed.'
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaveNotice(null);
    const updated: CustomerProfile = {
      uid: user.uid,
      displayName: profileName.trim() || user.displayName || 'ORZEN Client',
      email: user.email || '',
      phone: phone.trim(),
      district,
      area: area.trim(),
      address: address.trim(),
      createdAt: customerProfile?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'customers', user.uid), updated, { merge: true });
      onProfileSaved(updated);
      setSaveNotice(
        language === 'bn' ? 'প্রোফাইল সংরক্ষিত হয়েছে।' : 'Client profile saved.'
      );
    } catch {
      setSaveNotice(
        language === 'bn' ? 'সংরক্ষণ ব্যর্থ হয়েছে।' : 'Unable to save profile.'
      );
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-[#33080E]">
        <div className="border border-[#D8C9BA] bg-[#EAE0D4] p-8 space-y-6">
          <div className="text-center">
            <p className="text-[11px] tracking-[0.24em] uppercase text-[#4A0D15] font-semibold mb-2">
              ORZEN CLIENT PORTAL
            </p>
            <h1 className="font-editorial text-3xl font-medium text-[#33080E]">
              {language === 'bn' ? 'সাইন ইন করুন' : 'Sign In'}
            </h1>
            <p className="text-xs text-[#5D413E] mt-2 leading-relaxed">
              {language === 'bn'
                ? 'আপনার অর্ডার ইতিহাস এবং সংরক্ষিত ঠিকানা দেখতে Google দিয়ে সাইন ইন করুন।'
                : 'Sign in with Google to view your saved delivery profile and order history.'}
            </p>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleSignIn}
            className="w-full py-3.5 bg-[#4A0D15] text-[#FAF5EE] text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#60141E] disabled:opacity-50 transition-colors"
          >
            {busy ? 'Please wait...' : 'Continue with Google'}
          </button>

          {authError && (
            <p className="text-xs text-[#4A0D15] bg-[#FAF5EE] border border-[#4A0D15] p-2.5">
              {authError}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10 text-[#33080E]">
      <div className="border-b border-[#D8C9BA] pb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.24em] uppercase text-[#4A0D15] font-semibold mb-1">
            CLIENT ACCOUNT
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#33080E]">
            {profileName || user.email}
          </h1>
          <p className="text-xs text-[#7D6360] mt-1">{user.email}</p>
        </div>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#4A0D15] text-[#FAF5EE] text-xs tracking-[0.18em] uppercase font-semibold hover:bg-[#60141E] transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              Open Admin Dashboard
            </button>
          )}
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#D8C9BA] bg-[#FAF5EE] text-[#33080E] text-xs tracking-[0.18em] uppercase hover:border-[#4A0D15] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-5 border border-[#D8C9BA] bg-[#EAE0D4] p-6 space-y-4 h-fit"
        >
          <h2 className="text-xs tracking-[0.22em] uppercase font-semibold text-[#4A0D15]">
            {language === 'bn' ? 'সংরক্ষিত ঠিকানা' : 'Saved Delivery Profile'}
          </h2>
          <div>
            <label className="block text-xs font-medium mb-1">Full Name</label>
            <input
              type="text"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAF5EE] border border-[#D8C9BA] text-sm focus:outline-none focus:border-[#4A0D15]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Phone</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAF5EE] border border-[#D8C9BA] text-sm focus:outline-none focus:border-[#4A0D15]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">District</label>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3 py-2 bg-[#FAF5EE] border border-[#D8C9BA] text-sm focus:outline-none focus:border-[#4A0D15]"
              >
                {BD_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Area</label>
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full px-3 py-2 bg-[#FAF5EE] border border-[#D8C9BA] text-sm focus:outline-none focus:border-[#4A0D15]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Street Address</label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAF5EE] border border-[#D8C9BA] text-sm focus:outline-none focus:border-[#4A0D15]"
            />
          </div>
          <button
            type="submit"
            className="w-full py-3 bg-[#4A0D15] text-[#FAF5EE] text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#60141E] transition-colors"
          >
            Save Profile
          </button>
          {saveNotice && <p className="text-xs text-[#4A0D15] font-medium">{saveNotice}</p>}
        </form>

        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-xs tracking-[0.22em] uppercase font-semibold text-[#4A0D15]">
            {language === 'bn' ? 'আপনার অর্ডার ইতিহাস' : 'Your Order History'} ({myOrders.length})
          </h2>

          {myOrders.length === 0 ? (
            <div className="border border-[#D8C9BA] bg-[#FAF5EE] p-8 text-sm text-[#7D6360]">
              {language === 'bn'
                ? 'এই অ্যাকাউন্টে এখনো কোনো অর্ডার নেই।'
                : 'No orders placed under this account yet.'}
            </div>
          ) : (
            myOrders.map((ord) => {
              const courierLiveUrl = resolveCourierTrackingUrl(
                ord.courierCode,
                ord.courierTrackingId,
                ord.courierTrackingUrl
              );
              return (
                <div key={ord.id} className="border border-[#D8C9BA] bg-[#FAF5EE] p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold tabular-nums text-[#33080E]">{ord.orderNumber}</p>
                      <p className="text-xs text-[#7D6360]">
                        {new Date(ord.createdAt).toLocaleDateString()} · {ord.paymentMethod} ({ord.paymentStatus})
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="inline-block px-2.5 py-1 bg-[#4A0D15] text-[#FAF5EE] text-[10px] tracking-[0.16em] uppercase font-medium">
                        {ord.orderStatus}
                      </span>
                      <p className="text-sm font-semibold tabular-nums mt-1 text-[#4A0D15]">
                        {formatBDT(ord.total)}
                      </p>
                    </div>
                  </div>
                  {(ord.courierName || ord.courierTrackingId) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#EAE0D4] border border-[#D8C9BA] px-3 py-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 text-[#5D413E]">
                        <Truck className="w-3.5 h-3.5 text-[#4A0D15]" />
                        <span className="font-medium text-[#33080E]">{ord.courierName || 'Courier'}</span>
                        {ord.courierTrackingId && (
                          <span className="text-[#5D413E] tabular-nums">
                            · CN: {ord.courierTrackingId}
                          </span>
                        )}
                      </span>
                      {courierLiveUrl && (
                        <a
                          href={courierLiveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#4A0D15] underline underline-offset-4"
                        >
                          Live Track
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => onTrackOrder(ord.orderNumber, ord.phone)}
                    className="text-xs tracking-[0.16em] uppercase text-[#4A0D15] font-semibold underline underline-offset-4 hover:text-[#60141E]"
                  >
                    Track Shipment →
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
