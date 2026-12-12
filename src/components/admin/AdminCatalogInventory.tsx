import React, { useState } from 'react';
import { Check, CheckCircle2, Edit2, Minus, Palette, Plus, Trash2, Upload, X } from 'lucide-react';
import { addDoc, collection, deleteDoc, doc, setDoc, updateDoc } from 'firebase/firestore';
import { MENSWEAR_COLOR_PRESETS, isLightHexColor, resolveColorHex } from '../../lib/colors';
import { db, uploadMediaFile } from '../../lib/firebase';
import { formatBDT } from '../../lib/i18n';
import { Category, CategoryIconKey, Product, ProductStatus } from '../../types/store';
import { CategoryLineIcon } from '../CategoryIcons';
import { SmartImage } from '../SmartImage';

const QUICK_SIZES = ['S', 'M', 'L', 'XL', 'XXL', '30', '32', '34', '36'];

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
  const [pColorList, setPColorList] = useState<string[]>(['Obsidian Black', 'Ivory']);
  const [pColorHexes, setPColorHexes] = useState<Record<string, string>>({});
  const [pColorImages, setPColorImages] = useState<Record<string, string>>({});
  const [customColorName, setCustomColorName] = useState('');
  const [customColorHex, setCustomColorHex] = useState('#1B2A4A');
  const [uploadingColorImg, setUploadingColorImg] = useState<string | null>(null);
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
    setPColorList(['Obsidian Black', 'Ivory']);
    setPColorHexes({
      'Obsidian Black': '#111111',
      Ivory: '#F3EFE6',
    });
    setPColorImages({});
    setCustomColorName('');
    setCustomColorHex('#1B2A4A');
    setPDesc('');
    setPImagesText('');
    setPNewArrival(true);
    setPBestSeller(false);
    setPTrending(false);
    setPFeatured(false);
    setNotice(null);
    setErrorMsg(null);
    setShowProdForm(true);
  };

  const openEditProduct = (p: Product) => {
    const initialColors = Array.isArray(p.colors)
      ? p.colors.map((c) => c.trim()).filter(Boolean)
      : [];
    const initialHexes: Record<string, string> = { ...(p.colorHexes || {}) };
    initialColors.forEach((c) => {
      if (!initialHexes[c]) {
        initialHexes[c] = resolveColorHex(c);
      }
    });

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
    setPColorList(initialColors);
    setPColorHexes(initialHexes);
    setPColorImages({ ...(p.colorImages || {}) });
    setCustomColorName('');
    setCustomColorHex('#1B2A4A');
    setPDesc(p.description);
    setPImagesText(p.images.join('\n'));
    setPNewArrival(Boolean(p.isNewArrival));
    setPBestSeller(Boolean(p.isBestSeller));
    setPTrending(Boolean(p.isTrending));
    setPFeatured(Boolean(p.isFeatured));
    setNotice(null);
    setErrorMsg(null);
    setShowProdForm(true);
  };

  const togglePresetColor = (name: string, hex: string) => {
    const existing = pColorList.find((c) => c.toLowerCase() === name.toLowerCase());
    if (existing) {
      setPColorList((prev) => prev.filter((c) => c !== existing));
      setPColorImages((prev) => {
        const next = { ...prev };
        delete next[existing];
        return next;
      });
    } else {
      setPColorList((prev) => [...prev, name]);
      setPColorHexes((prev) => ({ ...prev, [name]: hex }));
    }
  };

  const handleAddCustomColor = () => {
    const trimmed = customColorName.trim();
    if (!trimmed) return;
    const duplicate = pColorList.find((c) => c.toLowerCase() === trimmed.toLowerCase());
    if (duplicate) {
      setPColorHexes((prev) => ({ ...prev, [duplicate]: customColorHex }));
      setCustomColorName('');
      return;
    }
    setPColorList((prev) => [...prev, trimmed]);
    setPColorHexes((prev) => ({ ...prev, [trimmed]: customColorHex }));
    setCustomColorName('');
  };

  const handleRemoveColor = (colorName: string) => {
    setPColorList((prev) => prev.filter((c) => c !== colorName));
    setPColorImages((prev) => {
      const next = { ...prev };
      delete next[colorName];
      return next;
    });
    setPColorHexes((prev) => {
      const next = { ...prev };
      delete next[colorName];
      return next;
    });
  };

  const handleColorPhotoUpload = async (
    colorName: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingColorImg(colorName);
    setErrorMsg(null);
    setNotice(null);
    try {
      const url = await uploadMediaFile(file, 'products');
      setPColorImages((prev) => ({ ...prev, [colorName]: url }));
      setPImagesText((prev) => {
        const existing = prev
          .split('\n')
          .map((u) => u.trim())
          .filter(Boolean);
        return existing.includes(url) ? existing.join('\n') : [...existing, url].join('\n');
      });
      setNotice(`Photo linked to color "${colorName}". Tap "Save & Publish Product" to save.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Color photo upload failed: ${err.message}`
          : 'Could not upload color photo.'
      );
    } finally {
      setUploadingColorImg(null);
      e.target.value = '';
    }
  };

  const toggleQuickSize = (sz: string) => {
    const current = pSizes
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = current.includes(sz);
    const next = exists ? current.filter((s) => s !== sz) : [...current, sz];
    setPSizes(next.join(', '));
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
      const cleanColors = pColorList.map((c) => c.trim()).filter(Boolean);
      const cleanColorHexes: Record<string, string> = {};
      const cleanColorImages: Record<string, string> = {};
      cleanColors.forEach((c) => {
        if (pColorHexes[c]) cleanColorHexes[c] = pColorHexes[c];
        if (pColorImages[c]?.trim()) cleanColorImages[c] = pColorImages[c].trim();
      });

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
        colors: cleanColors,
        colorHexes: cleanColorHexes,
        colorImages: cleanColorImages,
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
          <div className="flex items-center gap-2 text-xs text-[#28090D] bg-[#FFFDF9] border border-[#E4DCD4] rounded-2xl px-4 py-3">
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
          className="border border-[#E4DCD4] rounded-3xl bg-[#FFFDF9] p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-5 gap-4 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">Category Name (EN)</label>
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">Name (বাংলা)</label>
            <input
              type="text"
              value={catNameBn}
              onChange={(e) => setCatNameBn(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">Line Icon</label>
            <select
              value={catIcon}
              onChange={(e) => setCatIcon(e.target.value as CategoryIconKey)}
              className="w-full px-3 py-2.5 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
            >
              {ICON_KEYS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">Order</label>
            <input
              type="number"
              value={catOrder}
              onChange={(e) => setCatOrder(Number(e.target.value))}
              className="w-full px-3 py-2.5 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-[#28090D] text-white text-xs tracking-[0.16em] uppercase font-semibold min-h-[42px] hover:bg-[#3D1117]"
          >
            Add / Save Category
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="rounded-2xl border border-[#E4DCD4] bg-[#FFFDF9] p-4 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-[#EFE9E2] border border-[#E4DCD4] text-[#28090D] flex items-center justify-center">
                  <CategoryLineIcon iconKey={cat.iconKey} className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[#28090D]">{cat.name}</p>
                  <p className="text-xs text-[#6E5B59]">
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
                      ? 'bg-[#28090D] text-white border-[#28090D]'
                      : 'bg-[#FFFDF9] text-[#6E5B59] border-[#E4DCD4]'
                  }`}
                >
                  {cat.isActive ? 'Visible' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(cat.id)}
                  className="p-1.5 border border-[#E4DCD4] rounded-lg text-red-600 hover:bg-red-50"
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
          <div className="flex items-center gap-2 text-xs text-[#28090D] bg-[#FFFDF9] border border-[#E4DCD4] rounded-2xl px-4 py-3">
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
              className="rounded-2xl border border-[#E4DCD4] bg-[#FFFDF9] p-4 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="font-medium text-sm text-[#28090D] truncate">{p.name}</p>
                <p className="text-[11px] text-[#6E5B59]">
                  {p.sku} · {p.category}
                </p>
                <span
                  className={`inline-block mt-1.5 px-2.5 py-0.5 rounded-lg text-xs font-semibold tabular-nums ${
                    p.stock <= 5
                      ? 'bg-[#28090D] text-white'
                      : 'bg-[#EFE9E2] text-[#28090D]'
                  }`}
                >
                  {p.stock} units
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleQuickStockDelta(p, -1)}
                  className="p-2.5 rounded-xl border border-[#E4DCD4] text-[#28090D]"
                  aria-label="Decrease stock"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickStockDelta(p, 1)}
                  className="p-2.5 rounded-xl border border-[#E4DCD4] text-[#28090D]"
                  aria-label="Increase stock"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickStockDelta(p, 10)}
                  className="px-3 py-2 rounded-xl border border-[#E4DCD4] text-xs font-semibold text-[#28090D]"
                >
                  +10
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Inventory Table */}
        <div className="hidden md:block border border-[#E4DCD4] rounded-2xl bg-[#FFFDF9] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E4DCD4] bg-[#EFE9E2]/70 text-[11px] tracking-[0.18em] uppercase text-[#6E5B59]">
                <th className="p-4">Product</th>
                <th className="p-4">SKU</th>
                <th className="p-4">Category</th>
                <th className="p-4">Stock Level</th>
                <th className="p-4">Quick Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DCD4] text-sm">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="p-4 font-medium text-[#28090D]">{p.name}</td>
                  <td className="p-4 text-xs text-[#6E5B59] tabular-nums">{p.sku}</td>
                  <td className="p-4 text-xs">{p.category}</td>
                  <td className="p-4 tabular-nums">
                    <span
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                        p.stock <= 5
                          ? 'bg-[#28090D] text-white'
                          : 'bg-[#EFE9E2] text-[#28090D]'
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
                        className="p-1.5 rounded-lg border border-[#E4DCD4] text-[#28090D] hover:border-[#28090D]"
                        aria-label="Decrease stock"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickStockDelta(p, 1)}
                        className="p-1.5 rounded-lg border border-[#E4DCD4] text-[#28090D] hover:border-[#28090D]"
                        aria-label="Increase stock"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickStockDelta(p, 10)}
                        className="px-2.5 py-1 rounded-lg border border-[#E4DCD4] text-xs text-[#28090D] hover:border-[#28090D]"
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
        <p className="text-xs text-[#6E5B59] tabular-nums">
          {products.length} products in catalog
        </p>
        <button
          type="button"
          onClick={openNewProduct}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#28090D] text-white text-xs tracking-[0.16em] uppercase font-semibold hover:bg-[#3D1117]"
        >
          <Plus className="w-4 h-4" />
          Add New Product
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-xs text-[#28090D] bg-[#FFFDF9] border border-[#E4DCD4] rounded-2xl px-4 py-3">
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
          className="border border-[#28090D]/25 bg-[#FFFDF9] rounded-3xl p-5 sm:p-7 space-y-5 shadow-sm"
        >
          <div className="flex justify-between items-center border-b border-[#E4DCD4] pb-3">
            <h3 className="text-xs tracking-[0.2em] uppercase font-semibold text-[#28090D]">
              {editingProdId ? 'Edit Product' : 'New ORZEN Product'}
            </h3>
            <button
              type="button"
              onClick={() => setShowProdForm(false)}
              className="text-xs underline text-[#6E5B59]"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#28090D] mb-1">Product Name (EN) *</label>
              <input
                type="text"
                required
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#28090D] mb-1">Name (বাংলা)</label>
              <input
                type="text"
                value={pNameBn}
                onChange={(e) => setPNameBn(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#28090D] mb-1">Category *</label>
              <select
                value={pCategory}
                onChange={(e) => setPCategory(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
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
              <label className="block text-xs font-medium text-[#28090D] mb-1">Regular Price (৳) *</label>
              <input
                type="number"
                required
                value={pRegular}
                onChange={(e) => setPRegular(Number(e.target.value))}
                className="w-full px-3 py-2.5 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#28090D] mb-1">Sale Price (৳)</label>
              <input
                type="number"
                value={pSale}
                onChange={(e) => setPSale(Number(e.target.value))}
                className="w-full px-3 py-2.5 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#28090D] mb-1">Stock Qty *</label>
              <input
                type="number"
                required
                value={pStock}
                onChange={(e) => setPStock(Number(e.target.value))}
                className="w-full px-3 py-2.5 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#28090D] mb-1">SKU *</label>
              <input
                type="text"
                required
                value={pSku}
                onChange={(e) => setPSku(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm uppercase"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-medium text-[#28090D] mb-1">Status</label>
              <select
                value={pStatus}
                onChange={(e) => setPStatus(e.target.value as ProductStatus)}
                className="w-full px-3 py-2.5 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
              >
                <option value="active">Active (Live)</option>
                <option value="draft">Draft (Hidden)</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div className="space-y-2.5">
            <label className="block text-xs font-medium text-[#28090D]">
              Sizes / সাইজ (comma separated or tap below)
            </label>
            <input
              type="text"
              value={pSizes}
              onChange={(e) => setPSizes(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
            />
            <div className="flex flex-wrap gap-1.5">
              {QUICK_SIZES.map((sz) => {
                const active = pSizes
                  .split(',')
                  .map((s) => s.trim())
                  .includes(sz);
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => toggleQuickSize(sz)}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                      active
                        ? 'bg-[#28090D] text-white border-[#28090D] font-semibold'
                        : 'bg-[#FFFDF9] text-[#28090D] border-[#E4DCD4]'
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Options & Per-Color Photo Linking */}
          <div className="space-y-4 bg-[#EFE9E2]/70 border border-[#E4DCD4] rounded-2xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-[#28090D]" />
                <label className="text-xs font-semibold text-[#28090D]">
                  Color Options & Photo Linking (কালার অপশন সেট করুন)
                </label>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#FFFDF9] border border-[#E4DCD4] text-[#28090D]">
                {pColorList.length} selected
              </span>
            </div>

            <p className="text-[11px] text-[#6E5B59]">
              ট্যাপ করে কালার বেছে নিন অথবা নিচে নিজের মতো কালারের নাম লিখুন। চাইলে প্রতিটি কালারের সাথে আলাদা শার্টের ছবিও লিংক করতে পারবেন।
            </p>

            {/* Quick Menswear Preset Color Chips */}
            <div className="flex flex-wrap gap-2">
              {MENSWEAR_COLOR_PRESETS.map((preset) => {
                const isSelected = pColorList.some(
                  (c) => c.toLowerCase() === preset.name.toLowerCase()
                );
                const light = isLightHexColor(preset.hex);
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => togglePresetColor(preset.name, preset.hex)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs border transition-colors ${
                      isSelected
                        ? 'bg-[#28090D] text-white border-[#28090D] font-medium'
                        : 'bg-[#FFFDF9] text-[#28090D] border-[#E4DCD4] hover:border-[#28090D]'
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-full shrink-0 border ${
                        light ? 'border-[#999999]' : 'border-white/40'
                      }`}
                      style={{ backgroundColor: preset.hex }}
                    />
                    <span>{preset.name}</span>
                    {isSelected && <Check className="w-3 h-3" />}
                  </button>
                );
              })}
            </div>

            {/* Custom Color Adder */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <input
                type="color"
                value={customColorHex}
                onChange={(e) => setCustomColorHex(e.target.value)}
                className="w-11 h-10 p-1 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl cursor-pointer shrink-0"
                aria-label="Pick custom color shade"
              />
              <input
                type="text"
                placeholder="Custom color name (e.g. Bottle Green, Ash Grey, কফি)"
                value={customColorName}
                onChange={(e) => setCustomColorName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomColor();
                  }
                }}
                className="flex-1 min-w-[180px] px-3 py-2.5 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-xs"
              />
              <button
                type="button"
                onClick={handleAddCustomColor}
                className="px-4 py-2.5 rounded-xl bg-[#28090D] text-white text-xs font-semibold hover:bg-[#3D1117] shrink-0"
              >
                + Add Color
              </button>
            </div>

            {/* Selected Colors with Color-to-Photo Linking */}
            {pColorList.length > 0 && (
              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6E5B59]">
                  Active Colors on This Product ({pColorList.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {pColorList.map((col) => {
                    const hex = resolveColorHex(col, pColorHexes);
                    const linkedImg = pColorImages[col] || '';
                    return (
                      <div
                        key={`sel-col-${col}`}
                        className="bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl p-3 flex flex-col gap-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <input
                              type="color"
                              value={hex}
                              onChange={(e) =>
                                setPColorHexes((prev) => ({ ...prev, [col]: e.target.value }))
                              }
                              className="w-7 h-7 p-0.5 rounded-lg border border-[#E4DCD4] bg-[#FFFDF9] cursor-pointer shrink-0"
                              aria-label={`Edit swatch color for ${col}`}
                            />
                            <span className="text-xs font-semibold text-[#28090D] truncate">
                              {col}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveColor(col)}
                            className="p-1 text-[#6E5B59] hover:text-red-600"
                            aria-label={`Remove ${col}`}
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          {linkedImg && (
                            <SmartImage
                              src={linkedImg}
                              alt={col}
                              className="w-9 h-10 rounded-lg object-cover border border-[#E4DCD4] shrink-0"
                            />
                          )}
                          <select
                            value={linkedImg}
                            onChange={(e) =>
                              setPColorImages((prev) => ({
                                ...prev,
                                [col]: e.target.value,
                              }))
                            }
                            className="flex-1 min-w-0 px-2.5 py-2 bg-[#EFE9E2]/60 border border-[#E4DCD4] rounded-lg text-[11px]"
                            aria-label={`Link uploaded photo for ${col}`}
                          >
                            <option value="">Default product photo</option>
                            {parsedImageList.map((imgUrl, idx) => (
                              <option key={`opt-${col}-${idx}`} value={imgUrl}>
                                Gallery Photo #{idx + 1}
                              </option>
                            ))}
                          </select>

                          <label className="relative inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-[#28090D] text-[#28090D] text-[11px] font-semibold cursor-pointer hover:bg-[#28090D] hover:text-white shrink-0">
                            <Upload className="w-3 h-3" />
                            <span>{uploadingColorImg === col ? '...' : 'Photo'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleColorPhotoUpload(col, e)}
                              className="sr-only"
                            />
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#28090D] mb-1">Description</label>
            <textarea
              rows={2}
              value={pDesc}
              onChange={(e) => setPDesc(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-sm"
            />
          </div>

          <div className="space-y-3 bg-[#EFE9E2]/70 border border-[#E4DCD4] rounded-2xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-[#28090D]">
                Product Photos (Tap Upload from Android Phone or paste URLs)
              </label>
              <label className="relative inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#28090D] text-white text-xs font-medium cursor-pointer hover:bg-[#3D1117]">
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
              <p className="text-xs text-[#28090D] font-medium bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl px-3 py-2">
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
                  <div key={`thumb-${idx}-${imgUrl.slice(0, 32)}`} className="relative w-20 h-24 rounded-xl overflow-hidden border border-[#E4DCD4] bg-[#FFFDF9]">
                    <SmartImage src={imgUrl} alt={`Product ${idx + 1}`} className="w-full h-full object-cover" />
                    <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-[#28090D]/85 text-[#FAF8F5] text-[9px] font-semibold">
                      #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const filtered = parsedImageList.filter((_, i) => i !== idx);
                        setPImagesText(filtered.join('\n'));
                        setPColorImages((prev) => {
                          const next = { ...prev };
                          Object.keys(next).forEach((k) => {
                            if (next[k] === imgUrl) delete next[k];
                          });
                          return next;
                        });
                      }}
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-[#28090D]/85 text-[#FAF8F5] flex items-center justify-center"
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
              className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E4DCD4] rounded-xl text-xs font-mono"
            />
          </div>

          <div className="flex flex-wrap gap-5 text-xs text-[#28090D]">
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
            disabled={saving || uploadingImg || Boolean(uploadingColorImg)}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#28090D] text-white text-xs tracking-[0.18em] uppercase font-semibold hover:bg-[#3D1117] disabled:opacity-50"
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
            className="rounded-2xl border border-[#E4DCD4] bg-[#FFFDF9] p-4 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <SmartImage
                src={p.images?.[0]}
                alt={p.name}
                className="w-14 h-16 rounded-xl object-cover border border-[#E4DCD4] shrink-0"
              />
              <div className="min-w-0 space-y-0.5">
                <p className="font-medium text-sm text-[#28090D] truncate">{p.name}</p>
                <p className="text-[11px] text-[#6E5B59]">
                  {p.category} · {p.sku}
                </p>
                <p className="text-xs font-semibold text-[#28090D] tabular-nums">
                  {p.salePrice && p.salePrice > 0 ? formatBDT(p.salePrice) : formatBDT(p.regularPrice)} · Stock: {p.stock} · {p.status.toUpperCase()}
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openEditProduct(p)}
                className="p-2 rounded-xl border border-[#E4DCD4] text-[#28090D]"
                aria-label="Edit product"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDeleteProduct(p.id)}
                className="p-2 rounded-xl border border-[#E4DCD4] text-red-600"
                aria-label="Delete product"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block border border-[#E4DCD4] rounded-2xl bg-[#FFFDF9] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E4DCD4] bg-[#EFE9E2]/70 text-[11px] tracking-[0.18em] uppercase text-[#6E5B59]">
              <th className="p-4">Piece</th>
              <th className="p-4">Category</th>
              <th className="p-4">Price</th>
              <th className="p-4">Stock</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4DCD4] text-sm">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <SmartImage
                      src={p.images?.[0]}
                      alt={p.name}
                      className="w-10 h-12 rounded-lg object-cover border border-[#E4DCD4] shrink-0"
                    />
                    <div>
                      <p className="font-medium text-[#28090D]">{p.name}</p>
                      <p className="text-xs text-[#6E5B59]">{p.sku}</p>
                    </div>
                  </div>
                </td>
                <td className="p-4 text-xs">{p.category}</td>
                <td className="p-4 text-xs tabular-nums">
                  {p.salePrice && p.salePrice > 0 ? (
                    <>
                      <span className="font-semibold text-[#28090D]">{formatBDT(p.salePrice)}</span>{' '}
                      <span className="line-through text-[#6E5B59]">{formatBDT(p.regularPrice)}</span>
                    </>
                  ) : (
                    <span className="font-semibold text-[#28090D]">{formatBDT(p.regularPrice)}</span>
                  )}
                </td>
                <td className="p-4 text-xs tabular-nums">{p.stock}</td>
                <td className="p-4 text-xs uppercase">{p.status}</td>
                <td className="p-4 text-right">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditProduct(p)}
                      className="p-1.5 rounded-lg border border-[#E4DCD4] text-[#28090D] hover:border-[#28090D]"
                      aria-label="Edit product"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p.id)}
                      className="p-1.5 rounded-lg border border-[#E4DCD4] text-red-600 hover:border-red-600"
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
