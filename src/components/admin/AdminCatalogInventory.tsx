import React, { useState } from 'react';
import { CheckCircle2, Edit2, Minus, Plus, Trash2, Upload, X } from 'lucide-react';
import { addDoc, collection, deleteDoc, doc, setDoc, updateDoc } from 'firebase/firestore';
import { db, uploadMediaFile } from '../../lib/firebase';
import { formatBDT } from '../../lib/i18n';
import { Category, CategoryIconKey, Product, ProductStatus } from '../../types/store';
import { CategoryLineIcon } from '../CategoryIcons';
import { SmartImage } from '../SmartImage';

interface AdminCatalogInventoryProps {
  section: 'products' | 'categories' | 'inventory';
  products: Product[];
  categories: Category[];
  onRefresh: () => Promise<void>;
}

const ICON_KEYS: CategoryIconKey[] = [
  'shirts',
  't-shirts',
  'polos',
  'pants',
  'jeans',
  'panjabi',
  'formal-shoes',
  'sneakers',
  'jackets',
  'hoodies',
  'watches',
  'wallets',
  'belts',
  'accessories',
];

export const AdminCatalogInventory: React.FC<AdminCatalogInventoryProps> = ({
  section,
  products,
  categories,
  onRefresh,
}) => {
  // Product Form State
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [showProdForm, setShowProdForm] = useState(false);
  const [pName, setPName] = useState('');
  const [pNameBn, setPNameBn] = useState('');
  const [pCategory, setPCategory] = useState('Shirts');
  const [pSku, setPSku] = useState('');
  const [pRegular, setPRegular] = useState(0);
  const [pSale, setPSale] = useState(0);
  const [pStock, setPStock] = useState(10);
  const [pStatus, setPStatus] = useState<ProductStatus>('active');
  const [pSizes, setPSizes] = useState('S, M, L, XL');
  const [pColors, setPColors] = useState('Obsidian Black, Ivory');
  const [pDesc, setPDesc] = useState('');
  const [pImagesText, setPImagesText] = useState('');
  const [pNewArrival, setPNewArrival] = useState(true);
  const [pBestSeller, setPBestSeller] = useState(false);
  const [pTrending, setPTrending] = useState(false);
  const [pFeatured, setPFeatured] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Category Form State
  const [catName, setCatName] = useState('');
  const [catNameBn, setCatNameBn] = useState('');
  const [catIcon, setCatIcon] = useState<CategoryIconKey>('shirts');
  const [catOrder, setCatOrder] = useState(categories.length + 1);

  const openNewProduct = () => {
    setEditingProdId(null);
    setPName('');
    setPNameBn('');
    setPCategory(categories[0]?.name || 'Shirts');
    setPSku(`ORZ-${Math.floor(100 + Math.random() * 900)}`);
    setPRegular(3500);
    setPSale(0);
    setPStock(20);
    setPStatus('active');
    setPSizes('S, M, L, XL');
    setPColors('Obsidian Black, Ivory');
    setPDesc('');
    setPImagesText('');
    setPNewArrival(true);
    setPBestSeller(false);
    setPTrending(false);
    setPFeatured(false);
    setShowProdForm(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProdId(p.id);
    setPName(p.name);
    setPNameBn(p.nameBn || '');
    setPCategory(p.category);
    setPSku(p.sku);
    setPRegular(p.regularPrice);
    setPSale(p.salePrice || 0);
    setPStock(p.stock);
    setPStatus(p.status);
    setPSizes(p.sizes.join(', '));
    setPColors(p.colors.join(', '));
    setPDesc(p.description);
    setPImagesText(p.images.join('\n'));
    setPNewArrival(Boolean(p.isNewArrival));
    setPBestSeller(Boolean(p.isBestSeller));
    setPTrending(Boolean(p.isTrending));
    setPFeatured(Boolean(p.isFeatured));
    setShowProdForm(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingImg(true);
    setErrorMsg(null);
    setNotice(null);
    try {
      const urls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const url = await uploadMediaFile(files[i], 'products');
        urls.push(url);
      }
      setPImagesText((prev) => [prev.trim(), ...urls].filter(Boolean).join('\n'));
      setNotice(`${urls.length} photo(s) added! Tap "Save & Publish Product" below.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Image upload failed: ${err.message}`
          : 'Image upload failed. Please try a JPG or PNG photo.'
      );
    } finally {
      setUploadingImg(false);
      e.target.value = '';
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setNotice(null);
    try {
      const slug = pName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const payload = {
        name: pName.trim(),
        nameBn: pNameBn.trim(),
        slug: slug || `orzen-${Date.now()}`,
        description: pDesc.trim(),
        category: pCategory,
        regularPrice: Number(pRegular) || 0,
        salePrice: Number(pSale) > 0 ? Number(pSale) : 0,
        sku: pSku.trim().toUpperCase(),
        status: pStatus,
        stock: Math.max(0, Math.floor(Number(pStock) || 0)),
        sizes: pSizes
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        colors: pColors
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean),
        images: pImagesText
          .split('\n')
          .map((u) => u.trim())
          .filter(Boolean),
        isNewArrival: pNewArrival,
        isBestSeller: pBestSeller,
        isTrending: pTrending,
        isFeatured: pFeatured,
        updatedAt: new Date().toISOString(),
      };

      if (JSON.stringify(payload).length > 920000) {
        setErrorMsg(
          'Too many high-size photos on this single product (max ~5 uploaded photos). Remove extra photos or paste external image links.'
        );
        setSaving(false);
        return;
      }

      if (editingProdId && !editingProdId.startsWith('preview-')) {
        await updateDoc(doc(db, 'products', editingProdId), payload);
        setNotice(`"${payload.name}" updated in catalog.`);
      } else {
        await addDoc(collection(db, 'products'), {
          ...payload,
          rating: 5,
          reviewCount: 0,
          salesCount: 0,
          createdAt: new Date().toISOString(),
        });
        setNotice(`"${payload.name}" published to live catalog.`);
      }
      setShowProdForm(false);
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    setErrorMsg(null);
    setNotice(null);
    if (id.startsWith('preview-')) {
      setErrorMsg('Import starter catalog into Firestore first before deleting preview items.');
      return;
    }
    try {
      await deleteDoc(doc(db, 'products', id));
      setNotice('Product removed from catalog.');
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete product.');
    }
  };

  const handleQuickStockDelta = async (p: Product, delta: number) => {
    setErrorMsg(null);
    setNotice(null);
    if (p.id.startsWith('preview-')) {
      setErrorMsg('Import starter catalog into Firestore first before adjusting live stock.');
      return;
    }
    try {
      const next = Math.max(0, p.stock + delta);
      await updateDoc(doc(db, 'products', p.id), {
        stock: next,
        updatedAt: new Date().toISOString(),
      });
      setNotice(`Stock for "${p.name}" updated to ${next}.`);
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update stock.');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    setErrorMsg(null);
    setNotice(null);
    try {
      const slug = catName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      await setDoc(doc(db, 'categories', `cat-${slug}`), {
        name: catName.trim(),
        nameBn: catNameBn.trim() || catName.trim(),
        slug,
        iconKey: catIcon,
        displayOrder: Number(catOrder) || 99,
        isActive: true,
      });
      setCatName('');
      setCatNameBn('');
      setNotice('Category saved.');
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save category.');
    }
  };

  const handleToggleCategory = async (cat: Category) => {
    setErrorMsg(null);
    setNotice(null);
    try {
      await setDoc(
        doc(db, 'categories', cat.id),
        { ...cat, isActive: !cat.isActive },
        { merge: true }
      );
      setNotice(`Category "${cat.name}" is now ${!cat.isActive ? 'visible' : 'hidden'}.`);
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update category.');
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    setErrorMsg(null);
    setNotice(null);
    try {
      await deleteDoc(doc(db, 'categories', catId));
      setNotice('Category deleted.');
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete category.');
    }
  };

  if (section === 'categories') {
    return (
      <div className="space-y-6">
        {notice && (
          <div className="flex items-center gap-2 text-xs text-[#0C231F] bg-white border border-[#DCE6E3] rounded-2xl px-4 py-3">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {notice}
          </div>
        )}
        {errorMsg && (
          <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-2xl px-4 py-3">
            {errorMsg}
          </div>
        )}
        <form
          onSubmit={handleAddCategory}
          className="border border-[#DCE6E3] rounded-3xl bg-white p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-5 gap-4 items-end"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Category Name (EN)</label>
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="w-full px-3 py-2.5 bg-white border border-[#DCE6E3] rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Name (বাংলা)</label>
            <input
              type="text"
              value={catNameBn}
              onChange={(e) => setCatNameBn(e.target.value)}
              className="w-full px-3 py-2.5 bg-white border border-[#DCE6E3] rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Line Icon</label>
            <select
              value={catIcon}
              onChange={(e) => setCatIcon(e.target.value as CategoryIconKey)}
              className="w-full px-3 py-2.5 bg-white border border-[#DCE6E3] rounded-xl text-sm"
            >
              {ICON_KEYS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Order</label>
            <input
              type="number"
              value={catOrder}
              onChange={(e) => setCatOrder(Number(e.target.value))}
              className="w-full px-3 py-2.5 bg-white border border-[#DCE6E3] rounded-xl text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-[#0C231F] text-white text-xs tracking-[0.16em] uppercase font-semibold min-h-[42px]"
          >
            Add / Save Category
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="border border-[#E5E5E5] bg-white p-4 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-[#F6F6F4] border border-[#E5E5E5] flex items-center justify-center">
                  <CategoryLineIcon iconKey={cat.iconKey} className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-medium">{cat.name}</p>
                  <p className="text-xs text-[#767676]">
                    {cat.nameBn} · #{cat.displayOrder}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleCategory(cat)}
                  className={`px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] border rounded-lg ${
                    cat.isActive
                      ? 'bg-[#0C231F] text-white border-[#0C231F]'
                      : 'bg-white text-[#767676] border-[#DCE6E3]'
                  }`}
                >
                  {cat.isActive ? 'Visible' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(cat.id)}
                  className="p-1.5 border border-[#DCE6E3] rounded-lg text-red-600 hover:bg-red-50"
                  aria-label="Delete category"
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

  if (section === 'inventory') {
    return (
      <div className="space-y-4">
        {notice && (
          <div className="flex items-center gap-2 text-xs text-[#0C231F] bg-white border border-[#DCE6E3] rounded-2xl px-4 py-3">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {notice}
          </div>
        )}
        {errorMsg && (
          <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-2xl px-4 py-3">
            {errorMsg}
          </div>
        )}

        {/* Mobile Inventory Cards for Android Chrome */}
        <div className="grid grid-cols-1 gap-3 md:hidden">
          {products.map((p) => (
            <div
              key={`inv-mob-${p.id}`}
              className="rounded-2xl border border-[#DCE6E3] bg-white p-4 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="font-medium text-sm text-[#0C231F] truncate">{p.name}</p>
                <p className="text-[11px] text-[#5A706B]">
                  {p.sku} · {p.category}
                </p>
                <span
                  className={`inline-block mt-1.5 px-2.5 py-0.5 rounded-lg text-xs font-semibold tabular-nums ${
                    p.stock <= 5
                      ? 'bg-[#0C231F] text-white'
                      : 'bg-[#EFF3F2] text-[#0C231F]'
                  }`}
                >
                  {p.stock} units
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleQuickStockDelta(p, -1)}
                  className="p-2.5 rounded-xl border border-[#DCE6E3]"
                  aria-label="Decrease stock"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickStockDelta(p, 1)}
                  className="p-2.5 rounded-xl border border-[#DCE6E3]"
                  aria-label="Increase stock"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickStockDelta(p, 10)}
                  className="px-3 py-2 rounded-xl border border-[#DCE6E3] text-xs font-semibold"
                >
                  +10
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Inventory Table */}
        <div className="hidden md:block border border-[#DCE6E3] rounded-2xl bg-white overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#DCE6E3] bg-[#EFF3F2]/60 text-[11px] tracking-[0.18em] uppercase text-[#5A706B]">
                <th className="p-4">Product</th>
                <th className="p-4">SKU</th>
                <th className="p-4">Category</th>
                <th className="p-4">Stock Level</th>
                <th className="p-4">Quick Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE6E3] text-sm">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="p-4 font-medium">{p.name}</td>
                  <td className="p-4 text-xs text-[#5A706B] tabular-nums">{p.sku}</td>
                  <td className="p-4 text-xs">{p.category}</td>
                  <td className="p-4 tabular-nums">
                    <span
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                        p.stock <= 5
                          ? 'bg-[#0C231F] text-white'
                          : 'bg-[#EFF3F2] text-[#0C231F]'
                      }`}
                    >
                      {p.stock} units
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleQuickStockDelta(p, -1)}
                        className="p-1.5 rounded-lg border border-[#DCE6E3] hover:border-[#0C231F]"
                        aria-label="Decrease stock"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickStockDelta(p, 1)}
                        className="p-1.5 rounded-lg border border-[#DCE6E3] hover:border-[#0C231F]"
                        aria-label="Increase stock"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickStockDelta(p, 10)}
                        className="px-2.5 py-1 rounded-lg border border-[#DCE6E3] text-xs hover:border-[#0C231F]"
                      >
                        +10
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  const parsedImageList = pImagesText
    .split('\n')
    .map((u) => u.trim())
    .filter(Boolean);

  // Products CRUD View
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <p className="text-xs text-[#5A706B] tabular-nums">
          {products.length} products in catalog
        </p>
        <button
          type="button"
          onClick={openNewProduct}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0C231F] text-white text-xs tracking-[0.16em] uppercase font-semibold hover:bg-[#143731]"
        >
          <Plus className="w-4 h-4" />
          Add New Product
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-xs text-[#0C231F] bg-white border border-[#DCE6E3] rounded-2xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {notice}
        </div>
      )}
      {errorMsg && (
        <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-2xl px-4 py-3">
          {errorMsg}
        </div>
      )}

      {showProdForm && (
        <form
          onSubmit={handleSaveProduct}
          className="border border-[#0C231F]/25 bg-white rounded-3xl p-5 sm:p-7 space-y-5 shadow-sm"
        >
          <div className="flex justify-between items-center border-b border-[#DCE6E3] pb-3">
            <h3 className="text-xs tracking-[0.2em] uppercase font-semibold text-[#0C231F]">
              {editingProdId ? 'Edit Product' : 'New ORZEN Product'}
            </h3>
            <button
              type="button"
              onClick={() => setShowProdForm(false)}
              className="text-xs underline text-[#5A706B]"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Product Name (EN) *</label>
              <input
                type="text"
                required
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-[#DCE6E3] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Name (বাংলা)</label>
              <input
                type="text"
                value={pNameBn}
                onChange={(e) => setPNameBn(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-[#DCE6E3] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Category *</label>
              <select
                value={pCategory}
                onChange={(e) => setPCategory(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-[#DCE6E3] rounded-xl text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Regular Price (৳) *</label>
              <input
                type="number"
                required
                value={pRegular}
                onChange={(e) => setPRegular(Number(e.target.value))}
                className="w-full px-3 py-2.5 bg-white border border-[#DCE6E3] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Sale Price (৳)</label>
              <input
                type="number"
                value={pSale}
                onChange={(e) => setPSale(Number(e.target.value))}
                className="w-full px-3 py-2.5 bg-white border border-[#DCE6E3] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Stock Qty *</label>
              <input
                type="number"
                required
                value={pStock}
                onChange={(e) => setPStock(Number(e.target.value))}
                className="w-full px-3 py-2.5 bg-white border border-[#DCE6E3] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">SKU *</label>
              <input
                type="text"
                required
                value={pSku}
                onChange={(e) => setPSku(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-[#DCE6E3] rounded-xl text-sm uppercase"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-medium mb-1">Status</label>
              <select
                value={pStatus}
                onChange={(e) => setPStatus(e.target.value as ProductStatus)}
                className="w-full px-3 py-2.5 bg-white border border-[#DCE6E3] rounded-xl text-sm"
              >
                <option value="active">Active (Live)</option>
                <option value="draft">Draft (Hidden)</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Sizes (comma separated)</label>
              <input
                type="text"
                value={pSizes}
                onChange={(e) => setPSizes(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-[#DCE6E3] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Colors (comma separated)</label>
              <input
                type="text"
                value={pColors}
                onChange={(e) => setPColors(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-[#DCE6E3] rounded-xl text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <textarea
              rows={2}
              value={pDesc}
              onChange={(e) => setPDesc(e.target.value)}
              className="w-full px-3 py-2.5 bg-white border border-[#DCE6E3] rounded-xl text-sm"
            />
          </div>

          <div className="space-y-3 bg-[#EFF3F2]/60 border border-[#DCE6E3] rounded-2xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-[#0C231F]">
                Product Photos (Tap Upload from Android Phone or paste URLs)
              </label>
              <label className="relative inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0C231F] text-white text-xs font-medium cursor-pointer hover:bg-[#143731]">
                <Upload className="w-3.5 h-3.5" />
                {uploadingImg ? 'Processing Photo...' : 'Upload Photo'}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  className="sr-only"
                />
              </label>
            </div>

            {notice && (
              <p className="text-xs text-[#0C231F] font-medium bg-white border border-[#DCE6E3] rounded-xl px-3 py-2">
                {notice}
              </p>
            )}
            {errorMsg && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {errorMsg}
              </p>
            )}

            {parsedImageList.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {parsedImageList.map((imgUrl, idx) => (
                  <div key={`thumb-${idx}-${imgUrl.slice(0, 32)}`} className="relative w-20 h-24 rounded-xl overflow-hidden border border-[#DCE6E3] bg-white">
                    <SmartImage src={imgUrl} alt={`Product ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        const filtered = parsedImageList.filter((_, i) => i !== idx);
                        setPImagesText(filtered.join('\n'));
                      }}
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-[#0B0B0B]/85 text-white flex items-center justify-center"
                      aria-label="Remove image"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <textarea
              rows={2}
              placeholder="Image URLs appear here automatically after upload (or paste https://... links, one per line)"
              value={pImagesText}
              onChange={(e) => setPImagesText(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#DCE6E3] rounded-xl text-xs font-mono"
            />
          </div>

          <div className="flex flex-wrap gap-5 text-xs">
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={pNewArrival} onChange={(e) => setPNewArrival(e.target.checked)} />
              New Arrival
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={pBestSeller} onChange={(e) => setPBestSeller(e.target.checked)} />
              Best Seller
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={pTrending} onChange={(e) => setPTrending(e.target.checked)} />
              Trending
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={pFeatured} onChange={(e) => setPFeatured(e.target.checked)} />
              Featured
            </label>
          </div>

          <button
            type="submit"
            disabled={saving || uploadingImg}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#0C231F] text-white text-xs tracking-[0.18em] uppercase font-semibold disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save & Publish Product'}
          </button>
        </form>
      )}

      {/* Mobile Cards for Android Chrome */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {products.map((p) => (
          <div
            key={`mob-${p.id}`}
            className="rounded-2xl border border-[#DCE6E3] bg-white p-4 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <SmartImage
                src={p.images?.[0]}
                alt={p.name}
                className="w-14 h-16 rounded-xl object-cover border border-[#DCE6E3] shrink-0"
              />
              <div className="min-w-0 space-y-0.5">
                <p className="font-medium text-sm text-[#0C231F] truncate">{p.name}</p>
                <p className="text-[11px] text-[#5A706B]">
                  {p.category} · {p.sku}
                </p>
                <p className="text-xs font-semibold text-[#0C231F] tabular-nums">
                  {p.salePrice && p.salePrice > 0 ? formatBDT(p.salePrice) : formatBDT(p.regularPrice)} · Stock: {p.stock} · {p.status.toUpperCase()}
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openEditProduct(p)}
                className="p-2 rounded-xl border border-[#DCE6E3] text-[#0C231F]"
                aria-label="Edit product"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDeleteProduct(p.id)}
                className="p-2 rounded-xl border border-[#DCE6E3] text-red-600"
                aria-label="Delete product"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block border border-[#DCE6E3] rounded-2xl bg-white overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#DCE6E3] bg-[#EFF3F2]/60 text-[11px] tracking-[0.18em] uppercase text-[#5A706B]">
              <th className="p-4">Piece</th>
              <th className="p-4">Category</th>
              <th className="p-4">Price</th>
              <th className="p-4">Stock</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE6E3] text-sm">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <SmartImage
                      src={p.images?.[0]}
                      alt={p.name}
                      className="w-10 h-12 rounded-lg object-cover border border-[#DCE6E3] shrink-0"
                    />
                    <div>
                      <p className="font-medium text-[#0C231F]">{p.name}</p>
                      <p className="text-xs text-[#5A706B]">{p.sku}</p>
                    </div>
                  </div>
                </td>
                <td className="p-4 text-xs">{p.category}</td>
                <td className="p-4 text-xs tabular-nums">
                  {p.salePrice && p.salePrice > 0 ? (
                    <>
                      <span className="font-semibold">{formatBDT(p.salePrice)}</span>{' '}
                      <span className="line-through text-[#767676]">{formatBDT(p.regularPrice)}</span>
                    </>
                  ) : (
                    <span className="font-semibold">{formatBDT(p.regularPrice)}</span>
                  )}
                </td>
                <td className="p-4 text-xs tabular-nums">{p.stock}</td>
                <td className="p-4 text-xs uppercase">{p.status}</td>
                <td className="p-4 text-right">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditProduct(p)}
                      className="p-1.5 rounded-lg border border-[#DCE6E3] hover:border-[#0C231F]"
                      aria-label="Edit product"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p.id)}
                      className="p-1.5 rounded-lg border border-[#DCE6E3] text-red-600 hover:border-red-600"
                      aria-label="Delete product"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
