import React, { useEffect, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { LogOut, ShieldCheck } from 'lucide-react';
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
  createUserWithEmailAndPassword,
  db,
  googleProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
} from '../lib/firebase';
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
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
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
            ? 'এই ডোমেইনে Google পপ-আপ চালু নেই। নিচে ইমেইল ও পাসওয়ার্ড দিয়ে লগইন বা অ্যাকাউন্ট তৈরি করুন।'
            : 'Google popup is not enabled on this domain yet. Please sign in with Email & Password below.'
        );
      } else {
        setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setBusy(true);
    try {
      if (authMode === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (fullName.trim()) {
          await updateProfile(cred.user, { displayName: fullName.trim() });
        }
        await setDoc(doc(db, 'customers', cred.user.uid), {
          uid: cred.user.uid,
          displayName: fullName.trim() || email.split('@')[0],
          email: email.trim(),
          createdAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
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
      <div className="max-w-md mx-auto px-4 py-16 text-[#0B0B0B]">
        <div className="border border-[#E5E5E5] bg-[#F6F6F4] p-8 space-y-6">
          <div className="text-center">
            <p className="text-[11px] tracking-[0.24em] uppercase text-[#767676] mb-2">
              ORZEN CLIENT PORTAL
            </p>
            <h1 className="font-editorial text-3xl font-medium">
              {authMode === 'login'
                ? language === 'bn'
                  ? 'সাইন ইন করুন'
                  : 'Sign In'
                : language === 'bn'
                  ? 'নতুন অ্যাকাউন্ট'
                  : 'Create Account'}
            </h1>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleSignIn}
            className="w-full py-3 bg-[#0B0B0B] text-white text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#1F1F1F] disabled:opacity-50"
          >
            Continue with Google
          </button>

          <div className="flex items-center gap-3 text-xs text-[#767676]">
            <div className="h-px flex-1 bg-[#E5E5E5]" />
            <span>OR</span>
            <div className="h-px flex-1 bg-[#E5E5E5]" />
          </div>

          <form onSubmit={handleEmailAuth} className="space-y-4">
            {authMode === 'register' && (
              <div>
                <label className="block text-xs font-medium mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5E5E5] text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-[#E5E5E5] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-[#E5E5E5] text-sm"
              />
            </div>

            {authError && (
              <p className="text-xs text-[#0B0B0B] bg-white border border-[#0B0B0B] p-2.5">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 border border-[#0B0B0B] bg-white text-[#0B0B0B] text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#0B0B0B] hover:text-white transition-colors"
            >
              {authMode === 'login' ? 'Sign In with Email' : 'Create Account'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
            className="w-full text-center text-xs text-[#5C5C5C] hover:text-[#0B0B0B] underline underline-offset-4"
          >
            {authMode === 'login'
              ? "Don't have an account? Create one"
              : 'Already registered? Sign In'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10 text-[#0B0B0B]">
      <div className="border-b border-[#E5E5E5] pb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.24em] uppercase text-[#767676] mb-1">
            CLIENT ACCOUNT
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium">
            {profileName || user.email}
          </h1>
          <p className="text-xs text-[#767676] mt-1">{user.email}</p>
        </div>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B0B0B] text-white text-xs tracking-[0.18em] uppercase font-semibold"
            >
              <ShieldCheck className="w-4 h-4" />
              Open Admin Dashboard
            </button>
          )}
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#E5E5E5] text-xs tracking-[0.18em] uppercase hover:border-[#0B0B0B]"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-5 border border-[#E5E5E5] bg-[#F6F6F4] p-6 space-y-4 h-fit"
        >
          <h2 className="text-xs tracking-[0.22em] uppercase font-semibold">
            {language === 'bn' ? 'সংরক্ষিত ঠিকানা' : 'Saved Delivery Profile'}
          </h2>
          <div>
            <label className="block text-xs font-medium mb-1">Full Name</label>
            <input
              type="text"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#E5E5E5] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Phone</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#E5E5E5] text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">District</label>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#E5E5E5] text-sm"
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
                className="w-full px-3 py-2 bg-white border border-[#E5E5E5] text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Street Address</label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#E5E5E5] text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full py-3 bg-[#0B0B0B] text-white text-xs tracking-[0.2em] uppercase font-semibold"
          >
            Save Profile
          </button>
          {saveNotice && <p className="text-xs text-[#0B0B0B]">{saveNotice}</p>}
        </form>

        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-xs tracking-[0.22em] uppercase font-semibold">
            {language === 'bn' ? 'আপনার অর্ডার ইতিহাস' : 'Your Order History'} ({myOrders.length})
          </h2>

          {myOrders.length === 0 ? (
            <div className="border border-[#E5E5E5] p-8 text-sm text-[#767676]">
              {language === 'bn'
                ? 'এই অ্যাকাউন্টে এখনো কোনো অর্ডার নেই।'
                : 'No orders placed under this account yet.'}
            </div>
          ) : (
            myOrders.map((ord) => (
              <div key={ord.id} className="border border-[#E5E5E5] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold tabular-nums">{ord.orderNumber}</p>
                    <p className="text-xs text-[#767676]">
                      {new Date(ord.createdAt).toLocaleDateString()} · {ord.paymentMethod} ({ord.paymentStatus})
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="inline-block px-2.5 py-1 bg-[#0B0B0B] text-white text-[10px] tracking-[0.16em] uppercase">
                      {ord.orderStatus}
                    </span>
                    <p className="text-sm font-semibold tabular-nums mt-1">
                      {formatBDT(ord.total)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onTrackOrder(ord.orderNumber, ord.phone)}
                  className="text-xs tracking-[0.16em] uppercase underline underline-offset-4"
                >
                  Track Shipment →
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
