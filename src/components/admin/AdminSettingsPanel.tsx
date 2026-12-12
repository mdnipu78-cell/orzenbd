import React, { useEffect, useState } from 'react';
import { LineChart, Plus, Shield, Trash2, Truck, Upload } from 'lucide-react';
import { addDoc, collection, deleteDoc, doc, setDoc } from 'firebase/firestore';
import { isValidGa4Id, isValidMetaPixelId } from '../../lib/analytics';
import { COURIER_PARTNERS } from '../../lib/couriers';
import { auth, db, PRIMARY_ADMIN_EMAIL, uploadMediaFile } from '../../lib/firebase';
import { formatBDT } from '../../lib/i18n';
import {
  AdminUserRecord,
  Coupon,
  PaymentRecord,
  ShippingSettings,
  WebsiteSettings,
} from '../../types/store';
import { OrzenLogo } from '../OrzenLogo';

interface AdminSettingsPanelProps {
  section: 'coupons' | 'payments' | 'shipping' | 'banners' | 'website' | 'security';
  coupons: Coupon[];
  shippingSettings: ShippingSettings;
  websiteSettings: WebsiteSettings;
  paymentRecords: PaymentRecord[];
  adminRecords: AdminUserRecord[];
  onRefresh: () => Promise<void>;
}

export const AdminSettingsPanel: React.FC<AdminSettingsPanelProps> = ({
  section,
  coupons,
  shippingSettings,
  websiteSettings,
  paymentRecords,
  adminRecords,
  onRefresh,
}) => {
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Coupon form
  const [cCode, setCCode] = useState('');
  const [cType, setCType] = useState<'percent' | 'fixed'>('percent');
  const [cVal, setCVal] = useState(10);
  const [cMin, setCMin] = useState(1500);
  const [cExp, setCExp] = useState('2027-12-31');

  // Shipping & Courier form
  const [insideDhaka, setInsideDhaka] = useState(shippingSettings.insideDhakaCharge);
  const [outsideDhaka, setOutsideDhaka] = useState(shippingSettings.outsideDhakaCharge);
  const [freeThreshold, setFreeThreshold] = useState(shippingSettings.freeShippingThreshold);
  const [estInside, setEstInside] = useState(shippingSettings.estimatedDaysInside);
  const [estOutside, setEstOutside] = useState(shippingSettings.estimatedDaysOutside);
  const [defaultCourier, setDefaultCourier] = useState(
    shippingSettings.defaultCourier || 'steadfast'
  );
  const [enabledCouriers, setEnabledCouriers] = useState<string[]>(
    shippingSettings.enabledCouriers && shippingSettings.enabledCouriers.length > 0
      ? shippingSettings.enabledCouriers
      : ['steadfast', 'pathao', 'redx', 'sundarban', 'own-rider']
  );

  // Website / Banners / Payment state
  const [siteForm, setSiteForm] = useState<WebsiteSettings>(websiteSettings);

  useEffect(() => {
    setInsideDhaka(shippingSettings.insideDhakaCharge);
    setOutsideDhaka(shippingSettings.outsideDhakaCharge);
    setFreeThreshold(shippingSettings.freeShippingThreshold);
    setEstInside(shippingSettings.estimatedDaysInside);
    setEstOutside(shippingSettings.estimatedDaysOutside);
    setDefaultCourier(shippingSettings.defaultCourier || 'steadfast');
    setEnabledCouriers(
      shippingSettings.enabledCouriers && shippingSettings.enabledCouriers.length > 0
        ? shippingSettings.enabledCouriers
        : ['steadfast', 'pathao', 'redx', 'sundarban', 'own-rider']
    );
  }, [shippingSettings]);

  useEffect(() => {
    setSiteForm(websiteSettings);
  }, [websiteSettings]);

  // New Admin UID
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cCode.trim()) return;
    setErrorMsg(null);
    setNotice(null);
    try {
      await addDoc(collection(db, 'coupons'), {
        code: cCode.trim().toUpperCase(),
        discountType: cType,
        value: Number(cVal) || 0,
        minOrderAmount: Number(cMin) || 0,
        expiresAt: cExp,
        isActive: true,
      });
      setCCode('');
      setNotice('Coupon created.');
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to create coupon.');
    }
  };

  const handleToggleCoupon = async (c: Coupon) => {
    setErrorMsg(null);
    setNotice(null);
    try {
      await setDoc(doc(db, 'coupons', c.id), { ...c, isActive: !c.isActive }, { merge: true });
      setNotice(`Coupon ${c.code} ${!c.isActive ? 'activated' : 'paused'}.`);
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to toggle coupon.');
    }
  };

  const handleDeleteCoupon = async (couponId: string) => {
    setErrorMsg(null);
    setNotice(null);
    try {
      await deleteDoc(doc(db, 'coupons', couponId));
      setNotice('Coupon deleted.');
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete coupon.');
    }
  };

  const handleSaveShipping = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      await setDoc(doc(db, 'shippingSettings', 'main'), {
        id: 'main',
        insideDhakaCharge: Number(insideDhaka) || 0,
        outsideDhakaCharge: Number(outsideDhaka) || 0,
        freeShippingThreshold: Number(freeThreshold) || 0,
        estimatedDaysInside: estInside,
        estimatedDaysOutside: estOutside,
        defaultCourier,
        enabledCouriers,
        updatedAt: new Date().toISOString(),
      });
      setNotice('Shipping & courier settings saved to Firestore.');
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save shipping settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveWebsite = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      await setDoc(doc(db, 'websiteSettings', 'main'), {
        ...siteForm,
        id: 'main',
        updatedAt: new Date().toISOString(),
      });
      setNotice('Website configuration saved and live on storefront.');
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save website configuration.');
    } finally {
      setSaving(false);
    }
  };

  const handleBannerUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'hero' | 'heroVideo' | 'offer' | 'logo'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const url = await uploadMediaFile(file, 'branding');
      if (target === 'hero') {
        const nextBanners = [...siteForm.heroBanners];
        if (nextBanners[0]) nextBanners[0] = { ...nextBanners[0], imageUrl: url };
        setSiteForm({ ...siteForm, heroBanners: nextBanners });
      } else if (target === 'heroVideo') {
        const nextBanners = [...siteForm.heroBanners];
        if (nextBanners[0]) nextBanners[0] = { ...nextBanners[0], videoUrl: url };
        setSiteForm({ ...siteForm, heroBanners: nextBanners });
      } else if (target === 'offer') {
        setSiteForm({
          ...siteForm,
          specialOffer: { ...siteForm.specialOffer, imageUrl: url },
        });
      } else {
        setSiteForm({ ...siteForm, logoUrl: url });
      }
      setNotice('Media ready! Click Save below to publish changes.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Media upload failed.');
    } finally {
      setSaving(false);
      e.target.value = '';
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim() || !newAdminEmail.trim()) return;
    setErrorMsg(null);
    setNotice(null);
    try {
      await setDoc(doc(db, 'admins', newAdminUid.trim()), {
        email: newAdminEmail.trim(),
        role: 'admin',
        createdAt: new Date().toISOString(),
      });
      setNewAdminUid('');
      setNewAdminEmail('');
      setNotice('Admin privilege granted.');
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to authorize admin.');
    }
  };

  const handleRevokeAdmin = async (record: AdminUserRecord) => {
    if (record.email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
      setErrorMsg('Primary Super Admin cannot be revoked.');
      return;
    }
    setErrorMsg(null);
    setNotice(null);
    try {
      await deleteDoc(doc(db, 'admins', record.uid));
      setNotice(`Admin access revoked for ${record.email}.`);
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to revoke admin.');
    }
  };

  if (section === 'coupons') {
    return (
      <div className="space-y-6">
        {notice && <p className="text-xs text-[#28090D] bg-[#FFFDF9] border border-[#E4DCD4] rounded-2xl px-4 py-3">{notice}</p>}
        {errorMsg && <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-2xl px-4 py-3">{errorMsg}</p>}
        <form
          onSubmit={handleCreateCoupon}
          className="border border-[#E4DCD4] rounded-3xl bg-[#FFFDF9] p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-6 gap-4 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">Coupon Code</label>
            <input
              type="text"
              required
              placeholder="EID15"
              value={cCode}
              onChange={(e) => setCCode(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm uppercase"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">Type</label>
            <select
              value={cType}
              onChange={(e) => setCType(e.target.value as 'percent' | 'fixed')}
              className="w-full px-3 py-2.5 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
            >
              <option value="percent">Percent (%)</option>
              <option value="fixed">Fixed (৳)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">Value</label>
            <input
              type="number"
              required
              value={cVal}
              onChange={(e) => setCVal(Number(e.target.value))}
              className="w-full px-3 py-2.5 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">Min Order (৳)</label>
            <input
              type="number"
              value={cMin}
              onChange={(e) => setCMin(Number(e.target.value))}
              className="w-full px-3 py-2.5 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">Expires On</label>
            <input
              type="date"
              value={cExp}
              onChange={(e) => setCExp(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#28090D] text-white text-xs uppercase tracking-[0.16em] font-semibold min-h-[42px] hover:bg-[#3D1117]"
          >
            <Plus className="w-4 h-4" />
            Add Coupon
          </button>
        </form>

        <div className="border border-[#E4DCD4] rounded-2xl bg-[#FFFDF9] divide-y divide-[#E4DCD4]">
          {coupons.map((c) => (
            <div key={c.id} className="p-4 flex items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-semibold text-sm text-[#28090D]">{c.code}</p>
                <p className="text-[#6E5B59]">
                  {c.discountType === 'percent' ? `${c.value}% off` : `${formatBDT(c.value)} off`} · Min{' '}
                  {formatBDT(c.minOrderAmount)} · Exp {c.expiresAt || 'None'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleCoupon(c)}
                  className={`px-3 py-1.5 rounded-lg border ${
                    c.isActive ? 'bg-[#28090D] text-white border-[#28090D]' : 'border-[#E4DCD4] text-[#6E5B59]'
                  }`}
                >
                  {c.isActive ? 'Active' : 'Paused'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCoupon(c.id)}
                  className="p-1.5 rounded-lg border border-[#E4DCD4] text-red-600 hover:bg-red-50"
                  aria-label="Delete coupon"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'shipping') {
    const toggleCourier = (id: string) => {
      setEnabledCouriers((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
    };

    return (
      <form
        onSubmit={handleSaveShipping}
        className="border border-[#E4DCD4] rounded-3xl bg-[#FFFDF9] p-6 sm:p-8 max-w-3xl space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">Inside Dhaka Charge (৳)</label>
            <input
              type="number"
              value={insideDhaka}
              onChange={(e) => setInsideDhaka(Number(e.target.value))}
              className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">Outside Dhaka Charge (৳)</label>
            <input
              type="number"
              value={outsideDhaka}
              onChange={(e) => setOutsideDhaka(Number(e.target.value))}
              className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">Free Shipping Threshold (৳)</label>
            <input
              type="number"
              value={freeThreshold}
              onChange={(e) => setFreeThreshold(Number(e.target.value))}
              className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">Dhaka Delivery Window</label>
            <input
              type="text"
              value={estInside}
              onChange={(e) => setEstInside(e.target.value)}
              className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#28090D] mb-1">Nationwide Delivery Window</label>
            <input
              type="text"
              value={estOutside}
              onChange={(e) => setEstOutside(e.target.value)}
              className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
            />
          </div>
        </div>

        <div className="border border-[#E4DCD4] bg-[#EFE9E2]/70 rounded-2xl p-5 space-y-4">
          <div className="flex items-start gap-2.5">
            <Truck className="w-4 h-4 text-[#28090D] mt-0.5 shrink-0" />
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#28090D]">
                Courier Partners (কুরিয়ার ডিসপ্যাচ সেটআপ)
              </h3>
              <p className="text-[11px] text-[#6E5B59] mt-0.5 leading-relaxed">
                অর্ডার ম্যানেজমেন্ট থেকে কোন কোন কুরিয়ারে পার্সেল পাঠাবেন তা সিলেক্ট করুন। কাস্টমার ওয়েবসাইট থেকে পার্সেলের লাইভ ট্র্যাকিং লিংক ও হোয়াটসঅ্যাপ নোটিফিকেশন পাবেন।
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1.5">
              Default Courier (প্রাইমারি কুরিয়ার)
            </label>
            <select
              value={defaultCourier}
              onChange={(e) => setDefaultCourier(e.target.value)}
              className="w-full sm:w-80 px-3 py-2.5 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
            >
              {COURIER_PARTNERS.map((cp) => (
                <option key={cp.id} value={cp.id}>
                  {cp.name} ({cp.nameBn})
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="text-xs font-medium text-[#28090D] mb-2">Active Courier Services in Dispatch Panel</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {COURIER_PARTNERS.map((cp) => {
                const checked = enabledCouriers.includes(cp.id);
                return (
                  <label
                    key={cp.id}
                    className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#FFFDF9] border-[#28090D] text-[#28090D] font-medium'
                        : 'bg-[#FFFDF9]/70 border-[#E4DCD4] text-[#6E5B59]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCourier(cp.id)}
                      />
                      <span>
                        {cp.name}{' '}
                        <span className="text-[11px] text-[#6E5B59]">· {cp.nameBn}</span>
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <p className="text-[11px] text-[#554341] leading-relaxed border-t border-[#E4DCD4] pt-3">
            নিরাপত্তার জন্য Steadfast/Pathao/RedX মার্চেন্ট API Key ওভার-দ্যা-ব্রাউজার (Netlify static build)-এ রাখা হয় না। অর্ডার পেজ থেকে ১ ক্লিকে কাস্টমারের নাম-ঠিকানা-COD কপি করে কুরিয়ার পোর্টালে বুকিং দিন, তারপর CN/Tracking নম্বর বসালেই কাস্টমার লাইভ ট্র্যাকিং লিংক ও WhatsApp মেসেজ পেয়ে যাবেন।
          </p>
        </div>

        {notice && <p className="text-xs text-[#28090D] font-medium">{notice}</p>}
        {errorMsg && <p className="text-xs text-red-700">{errorMsg}</p>}
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-[#28090D] text-white text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#3D1117]"
        >
          {saving ? 'Saving...' : 'Save Shipping & Courier Rules'}
        </button>
      </form>
    );
  }

  if (section === 'payments') {
    return (
      <div className="space-y-8">
        <form
          onSubmit={handleSaveWebsite}
          className="border border-[#E4DCD4] rounded-3xl bg-[#FFFDF9] p-6 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <label className="flex items-center gap-2 rounded-xl border border-[#E4DCD4] bg-[#FFFDF9] p-3 text-[#28090D]">
              <input
                type="checkbox"
                checked={siteForm.paymentConfig.codEnabled}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    paymentConfig: { ...siteForm.paymentConfig, codEnabled: e.target.checked },
                  })
                }
              />
              Cash on Delivery Enabled
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-[#E4DCD4] bg-[#FFFDF9] p-3 text-[#28090D]">
              <input
                type="checkbox"
                checked={siteForm.paymentConfig.bkashEnabled}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    paymentConfig: { ...siteForm.paymentConfig, bkashEnabled: e.target.checked },
                  })
                }
              />
              bKash Enabled
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-[#E4DCD4] bg-[#FFFDF9] p-3 text-[#28090D]">
              <input
                type="checkbox"
                checked={siteForm.paymentConfig.nagadEnabled}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    paymentConfig: { ...siteForm.paymentConfig, nagadEnabled: e.target.checked },
                  })
                }
              />
              Nagad Enabled
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#28090D] mb-1">bKash Merchant / Wallet Number</label>
              <input
                type="text"
                value={siteForm.paymentConfig.bkashNumber}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    paymentConfig: { ...siteForm.paymentConfig, bkashNumber: e.target.value },
                  })
                }
                className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#28090D] mb-1">Nagad Merchant / Wallet Number</label>
              <input
                type="text"
                value={siteForm.paymentConfig.nagadNumber}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    paymentConfig: { ...siteForm.paymentConfig, nagadNumber: e.target.value },
                  })
                }
                className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">Checkout Payment Instructions</label>
            <textarea
              rows={2}
              value={siteForm.paymentConfig.paymentInstructions}
              onChange={(e) =>
                setSiteForm({
                  ...siteForm,
                  paymentConfig: {
                    ...siteForm.paymentConfig,
                    paymentInstructions: e.target.value,
                  },
                })
              }
              className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
            />
          </div>

          {notice && <p className="text-xs text-[#28090D] font-medium">{notice}</p>}
          {errorMsg && <p className="text-xs text-red-700">{errorMsg}</p>}
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-xl bg-[#28090D] text-white text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#3D1117]"
          >
            Save Payment Settings
          </button>
        </form>

        <div className="border border-[#E4DCD4] rounded-2xl bg-[#FFFDF9] overflow-x-auto">
          <div className="p-4 border-b border-[#E4DCD4] bg-[#EFE9E2]/70 text-xs font-semibold uppercase tracking-[0.18em] text-[#28090D]">
            Payment Audit Records ({paymentRecords.length})
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E4DCD4] text-[#6E5B59]">
                <th className="p-3">Order</th>
                <th className="p-3">Method</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Sender / TrxID</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DCD4]">
              {paymentRecords.map((pr) => (
                <tr key={pr.id}>
                  <td className="p-3 font-medium text-[#28090D] tabular-nums">{pr.orderNumber}</td>
                  <td className="p-3">{pr.method}</td>
                  <td className="p-3 tabular-nums">{formatBDT(pr.amount)}</td>
                  <td className="p-3">
                    {pr.senderNumber || '—'} · {pr.transactionId || '—'}
                  </td>
                  <td className="p-3">{pr.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (section === 'banners') {
    const hero = siteForm.heroBanners[0];
    return (
      <form
        onSubmit={handleSaveWebsite}
        className="border border-[#E4DCD4] rounded-3xl bg-[#FFFDF9] p-6 space-y-6"
      >
        {hero && (
          <div className="space-y-4 border-b border-[#E4DCD4] pb-6">
            <h3 className="text-xs tracking-[0.2em] uppercase font-semibold text-[#28090D]">
              Homepage Primary Hero Banner
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#28090D] mb-1">Eyebrow (EN)</label>
                <input
                  type="text"
                  value={hero.eyebrow}
                  onChange={(e) => {
                    const next = [...siteForm.heroBanners];
                    next[0] = { ...hero, eyebrow: e.target.value };
                    setSiteForm({ ...siteForm, heroBanners: next });
                  }}
                  className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#28090D] mb-1">Headline (EN)</label>
                <input
                  type="text"
                  value={hero.title}
                  onChange={(e) => {
                    const next = [...siteForm.heroBanners];
                    next[0] = { ...hero, title: e.target.value };
                    setSiteForm({ ...siteForm, heroBanners: next });
                  }}
                  className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#28090D] mb-1">Headline (বাংলা)</label>
                <input
                  type="text"
                  value={hero.titleBn}
                  onChange={(e) => {
                    const next = [...siteForm.heroBanners];
                    next[0] = { ...hero, titleBn: e.target.value };
                    setSiteForm({ ...siteForm, heroBanners: next });
                  }}
                  className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#28090D] mb-1">Subtitle (EN)</label>
                <input
                  type="text"
                  value={hero.subtitle}
                  onChange={(e) => {
                    const next = [...siteForm.heroBanners];
                    next[0] = { ...hero, subtitle: e.target.value };
                    setSiteForm({ ...siteForm, heroBanners: next });
                  }}
                  className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#28090D] mb-1">Hero Image URL / Upload</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={hero.imageUrl}
                    onChange={(e) => {
                      const next = [...siteForm.heroBanners];
                      next[0] = { ...hero, imageUrl: e.target.value };
                      setSiteForm({ ...siteForm, heroBanners: next });
                    }}
                    className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-xs"
                  />
                  <label className="px-3.5 py-2 border border-[#28090D] text-[#28090D] rounded-xl text-xs cursor-pointer inline-flex items-center gap-1 shrink-0 hover:bg-[#EFE9E2]">
                    <Upload className="w-3.5 h-3.5" />
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleBannerUpload(e, 'hero')}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#28090D] mb-1">
                  Hero Motion Video URL / Upload (.mp4 / .webm — Optional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Paste .mp4 video link or upload short fashion clip"
                    value={hero.videoUrl || ''}
                    onChange={(e) => {
                      const next = [...siteForm.heroBanners];
                      next[0] = { ...hero, videoUrl: e.target.value };
                      setSiteForm({ ...siteForm, heroBanners: next });
                    }}
                    className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-xs"
                  />
                  <label className="px-3.5 py-2 border border-[#28090D] text-[#28090D] rounded-xl text-xs cursor-pointer inline-flex items-center gap-1 shrink-0 hover:bg-[#EFE9E2]">
                    <Upload className="w-3.5 h-3.5" />
                    Video
                    <input
                      type="file"
                      accept="video/mp4,video/webm"
                      onChange={(e) => handleBannerUpload(e, 'heroVideo')}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs tracking-[0.2em] uppercase font-semibold text-[#28090D]">
              Special Offers Banner
            </h3>
            <label className="inline-flex items-center gap-2 text-xs text-[#28090D]">
              <input
                type="checkbox"
                checked={siteForm.specialOffer.enabled}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    specialOffer: { ...siteForm.specialOffer, enabled: e.target.checked },
                  })
                }
              />
              Show Banner on Homepage
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#28090D] mb-1">Offer Title (EN)</label>
              <input
                type="text"
                value={siteForm.specialOffer.title}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    specialOffer: { ...siteForm.specialOffer, title: e.target.value },
                  })
                }
                className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#28090D] mb-1">Featured Coupon Code</label>
              <input
                type="text"
                value={siteForm.specialOffer.couponCode}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    specialOffer: { ...siteForm.specialOffer, couponCode: e.target.value },
                  })
                }
                className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm uppercase"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#28090D] mb-1">Offer Banner Image</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={siteForm.specialOffer.imageUrl}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      specialOffer: { ...siteForm.specialOffer, imageUrl: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-xs"
                />
                <label className="px-3.5 py-2 border border-[#28090D] text-[#28090D] rounded-xl text-xs cursor-pointer inline-flex items-center gap-1 shrink-0 hover:bg-[#EFE9E2]">
                  <Upload className="w-3.5 h-3.5" />
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleBannerUpload(e, 'offer')}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          </div>
        </div>

        {notice && <p className="text-xs text-[#28090D] font-medium">{notice}</p>}
        {errorMsg && <p className="text-xs text-red-700">{errorMsg}</p>}
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-[#28090D] text-white text-xs tracking-[0.18em] uppercase font-semibold hover:bg-[#3D1117]"
        >
          {saving ? 'Saving...' : 'Save Banners'}
        </button>
      </form>
    );
  }

  if (section === 'website') {
    return (
      <form
        onSubmit={handleSaveWebsite}
        className="border border-[#E4DCD4] rounded-3xl bg-[#FFFDF9] p-6 space-y-5 max-w-3xl"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">WhatsApp Business Number</label>
            <input
              type="text"
              value={siteForm.whatsappNumber}
              onChange={(e) => setSiteForm({ ...siteForm, whatsappNumber: e.target.value })}
              className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">Support Email</label>
            <input
              type="email"
              value={siteForm.supportEmail}
              onChange={(e) => setSiteForm({ ...siteForm, supportEmail: e.target.value })}
              className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">Support Phone</label>
            <input
              type="text"
              value={siteForm.supportPhone}
              onChange={(e) => setSiteForm({ ...siteForm, supportPhone: e.target.value })}
              className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
            />
          </div>
          <div className="sm:col-span-2 border border-[#E4DCD4] bg-[#EFE9E2]/60 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <label className="block text-xs font-medium text-[#28090D]">
                  Active ORZEN Logo (নতুন অক্সব্লাড লোগো প্রিভিউ)
                </label>
                <p className="text-[11px] text-[#6E5B59]">
                  নতুন ডিফল্ট লোগো রাখতে নিচের বক্সটি খালি রেখে Save করুন।
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-[#FAF8F5] border border-[#E4DCD4]">
                <OrzenLogo variant="dark" size="sm" logoUrl={siteForm.logoUrl} />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                placeholder="Leave blank for new ORZEN Oxblood logo"
                value={siteForm.logoUrl || ''}
                onChange={(e) => setSiteForm({ ...siteForm, logoUrl: e.target.value })}
                className="flex-1 min-w-[200px] px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-xs"
              />
              {siteForm.logoUrl && siteForm.logoUrl.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => setSiteForm({ ...siteForm, logoUrl: '' })}
                  className="px-3 py-2 border border-[#28090D] bg-[#28090D] text-[#FAF8F5] rounded-xl text-xs hover:bg-[#3D1117]"
                >
                  Use New Oxblood Logo
                </button>
              )}
              <label className="px-3 py-2 border border-[#28090D] text-[#28090D] rounded-xl text-xs cursor-pointer inline-flex items-center gap-1 shrink-0 hover:bg-[#EFE9E2]">
                <Upload className="w-3.5 h-3.5" />
                Upload
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleBannerUpload(e, 'logo')}
                  className="sr-only"
                />
              </label>
            </div>
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#28090D] mb-1">
            Showroom / Store Address (Optional)
          </label>
          <input
            type="text"
            placeholder="Optional — leave blank if online-only"
            value={siteForm.storeAddress}
            onChange={(e) => setSiteForm({ ...siteForm, storeAddress: e.target.value })}
            className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
          />
        </div>

        <div className="border border-[#E4DCD4] bg-[#EFE9E2]/70 rounded-2xl p-4 space-y-3">
          <div>
            <p className="text-xs font-semibold text-[#28090D]">
              Social Media Links (সোশ্যাল মিডিয়া লিংক — Footer-এ লোকেশনের নিচে দেখাবে)
            </p>
            <p className="text-[11px] text-[#6E5B59]">
              যেগুলোর লিংক বা @username বসাবেন, শুধু সেগুলোর আইকন কাস্টমার ওয়েবসাইটে দেখাবে।
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#28090D] mb-1">Facebook Page URL</label>
              <input
                type="text"
                placeholder="https://facebook.com/yourpage"
                value={siteForm.socialLinks?.facebook || ''}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    socialLinks: { ...(siteForm.socialLinks || {}), facebook: e.target.value },
                  })
                }
                className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#28090D] mb-1">Instagram URL / @Handle</label>
              <input
                type="text"
                placeholder="https://instagram.com/yourhandle"
                value={siteForm.socialLinks?.instagram || ''}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    socialLinks: { ...(siteForm.socialLinks || {}), instagram: e.target.value },
                  })
                }
                className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#28090D] mb-1">TikTok URL / @Handle</label>
              <input
                type="text"
                placeholder="https://tiktok.com/@yourhandle"
                value={siteForm.socialLinks?.tiktok || ''}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    socialLinks: { ...(siteForm.socialLinks || {}), tiktok: e.target.value },
                  })
                }
                className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#28090D] mb-1">YouTube Channel URL</label>
              <input
                type="text"
                placeholder="https://youtube.com/@yourchannel"
                value={siteForm.socialLinks?.youtube || ''}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    socialLinks: { ...(siteForm.socialLinks || {}), youtube: e.target.value },
                  })
                }
                className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-xs"
              />
            </div>
          </div>
        </div>

        {/* SEO & Customer Tracking (Meta Pixel & Google Analytics 4) */}
        <div className="border border-[#E4DCD4] bg-[#EFE9E2]/70 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <LineChart className="w-4 h-4 text-[#28090D] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-[#28090D]">
                  SEO &amp; Customer Tracker (এসইও এবং Meta Pixel / Google Analytics)
                </p>
                <p className="text-[11px] text-[#6E5B59] leading-relaxed mt-0.5">
                  On-page SEO, OpenGraph, Schema.org, robots.txt এবং sitemap.xml আগে থেকেই চালু আছে। Facebook Ads বা কাস্টমার ভিজিট ট্র্যাক করতে আপনার Meta Pixel ID ও Google Analytics 4 (GA4) ID এখানে বসিয়ে Save করুন।
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-[11px]">
            <span className="px-2.5 py-1 rounded-lg bg-[#28090D] text-white font-medium">
              Technical SEO &amp; Sitemap: চালু আছে
            </span>
            <span
              className={`px-2.5 py-1 rounded-lg border font-medium ${
                isValidMetaPixelId(siteForm.trackingConfig?.metaPixelId)
                  ? 'bg-[#28090D] text-white border-[#28090D]'
                  : 'bg-[#FFFDF9] text-[#6E5B59] border-[#E4DCD4]'
              }`}
            >
              Meta Pixel:{' '}
              {isValidMetaPixelId(siteForm.trackingConfig?.metaPixelId)
                ? 'Active'
                : 'ID বসালে চালু হবে'}
            </span>
            <span
              className={`px-2.5 py-1 rounded-lg border font-medium ${
                isValidGa4Id(siteForm.trackingConfig?.googleAnalyticsId)
                  ? 'bg-[#28090D] text-white border-[#28090D]'
                  : 'bg-[#FFFDF9] text-[#6E5B59] border-[#E4DCD4]'
              }`}
            >
              Google Analytics (GA4):{' '}
              {isValidGa4Id(siteForm.trackingConfig?.googleAnalyticsId)
                ? 'Active'
                : 'ID বসালে চালু হবে'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#28090D] mb-1">
                Meta / Facebook Pixel ID (শুধু সংখ্যা)
              </label>
              <input
                type="text"
                placeholder="e.g. 123456789012345"
                value={siteForm.trackingConfig?.metaPixelId || ''}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    trackingConfig: {
                      ...(siteForm.trackingConfig || {}),
                      metaPixelId: e.target.value,
                    },
                  })
                }
                className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#28090D] mb-1">
                Google Analytics 4 ID (GA4)
              </label>
              <input
                type="text"
                placeholder="e.g. G-XXXXXXXXXX"
                value={siteForm.trackingConfig?.googleAnalyticsId || ''}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    trackingConfig: {
                      ...(siteForm.trackingConfig || {}),
                      googleAnalyticsId: e.target.value,
                    },
                  })
                }
                className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-xs uppercase"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#28090D] mb-1">
                Google Search Console Verification Code (ঐচ্ছিক)
              </label>
              <input
                type="text"
                placeholder="Google Search Console-এর verification content কোড"
                value={siteForm.seoConfig?.googleSiteVerification || ''}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    seoConfig: {
                      ...(siteForm.seoConfig || {}),
                      googleSiteVerification: e.target.value,
                    },
                  })
                }
                className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#28090D] mb-1">
                Homepage SEO Title (Google সার্চ টাইটেল)
              </label>
              <input
                type="text"
                placeholder="ORZEN — THE ART OF STYLE | Luxury Menswear Bangladesh"
                value={siteForm.seoConfig?.metaTitle || ''}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    seoConfig: {
                      ...(siteForm.seoConfig || {}),
                      metaTitle: e.target.value,
                    },
                  })
                }
                className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#28090D] mb-1">
                Homepage SEO Description (Google ও Facebook প্রিভিউ বিবরণ)
              </label>
              <textarea
                rows={2}
                placeholder="Shop tailored shirts, panjabi, outerwear, footwear & luxury menswear in Bangladesh."
                value={siteForm.seoConfig?.metaDescription || ''}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    seoConfig: {
                      ...(siteForm.seoConfig || {}),
                      metaDescription: e.target.value,
                    },
                  })
                }
                className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-xs"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#28090D] mb-1">Delivery Policy</label>
          <textarea
            rows={2}
            value={siteForm.deliveryPolicy}
            onChange={(e) => setSiteForm({ ...siteForm, deliveryPolicy: e.target.value })}
            className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#28090D] mb-1">Return Policy</label>
          <textarea
            rows={2}
            value={siteForm.returnPolicy}
            onChange={(e) => setSiteForm({ ...siteForm, returnPolicy: e.target.value })}
            className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
          />
        </div>
        {notice && <p className="text-xs text-[#28090D] font-medium">{notice}</p>}
        {errorMsg && <p className="text-xs text-red-700">{errorMsg}</p>}
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-[#28090D] text-white text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#3D1117]"
        >
          Save Website Settings
        </button>
      </form>
    );
  }

  // Section 15: Admin Profile & Security
  return (
    <div className="space-y-8 max-w-3xl">
      <div className="border border-[#E4DCD4] rounded-3xl bg-[#FFFDF9] p-6 space-y-3">
        <div className="flex items-center gap-2 text-xs tracking-[0.2em] uppercase font-semibold text-[#28090D]">
          <Shield className="w-4 h-4" />
          Active Admin Session
        </div>
        <p className="text-sm font-medium text-[#28090D]">{auth.currentUser?.email}</p>
        <p className="text-xs text-[#6E5B59]">
          UID: {auth.currentUser?.uid} · Primary Super Admin: {PRIMARY_ADMIN_EMAIL}
        </p>
        <p className="text-xs text-[#554341]">
          App Check Status:{' '}
          {import.meta.env.VITE_FIREBASE_APP_CHECK_KEY
            ? 'Active (reCAPTCHA v3 configured)'
            : 'Ready (add VITE_FIREBASE_APP_CHECK_KEY in Netlify / .env)'}
        </p>
      </div>

      <form
        onSubmit={handleAddAdmin}
        className="border border-[#E4DCD4] rounded-3xl bg-[#EFE9E2]/70 p-6 space-y-4"
      >
        <h3 className="text-xs tracking-[0.2em] uppercase font-semibold text-[#28090D]">
          Authorize Additional Admin User
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            required
            placeholder="Firebase Auth UID"
            value={newAdminUid}
            onChange={(e) => setNewAdminUid(e.target.value)}
            className="px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
          />
          <input
            type="email"
            required
            placeholder="Admin Email"
            value={newAdminEmail}
            onChange={(e) => setNewAdminEmail(e.target.value)}
            className="px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
          />
        </div>
        {notice && <p className="text-xs text-[#28090D] font-medium">{notice}</p>}
        {errorMsg && <p className="text-xs text-red-700">{errorMsg}</p>}
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-[#28090D] text-white text-xs tracking-[0.16em] uppercase font-semibold hover:bg-[#3D1117]"
        >
          Grant Admin Role
        </button>
      </form>

      <div className="border border-[#E4DCD4] rounded-2xl bg-[#FFFDF9] divide-y divide-[#E4DCD4]">
        {adminRecords.map((a) => {
          const isPrimary = a.email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase();
          return (
            <div key={a.uid} className="p-4 flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <p className="font-semibold text-[#28090D] truncate">{a.email}</p>
                <p className="text-[#6E5B59] truncate">UID: {a.uid}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="uppercase tracking-[0.16em] text-[#554341]">{a.role}</span>
                {!isPrimary && a.uid !== auth.currentUser?.uid && (
                  <button
                    type="button"
                    onClick={() => handleRevokeAdmin(a)}
                    className="p-1.5 rounded-lg border border-[#E4DCD4] text-red-600 hover:bg-red-50"
                    aria-label="Revoke admin access"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
