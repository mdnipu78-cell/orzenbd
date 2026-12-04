import React, { useState } from 'react';
import { Edit2, Minus, Plus, Trash2, Upload } from 'lucide-react';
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
    try {
      const urls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const url = await uploadMediaFile(files[i], 'products');
        urls.push(url);
      }
      setPImagesText((prev) => [prev.trim(), ...urls].filter(Boolean).join('\n'));
    } catch (err) {
      console.error('Upload failed:', err);
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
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

      if (editingProdId) {
        await updateDoc(doc(db, 'products', editingProdId), payload);
      } else {
        await addDoc(collection(db, 'products'), {
          ...payload,
          rating: 5,
          reviewCount: 0,
          salesCount: 0,
          createdAt: new Date().toISOString(),
        });
      }
      setShowProdForm(false);
      await onRefresh();
    } catch (err) {
      console.error('Save product error:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    await deleteDoc(doc(db, 'products', id));
    await onRefresh();
  };

  const handleQuickStockDelta = async (p: Product, delta: number) => {
    const next = Math.max(0, p.stock + delta);
    await updateDoc(doc(db, 'products', p.id), {
      stock: next,
      updatedAt: new Date().toISOString(),
    });
    await onRefresh();
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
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
    await onRefresh();
  };

  const handleToggleCategory = async (cat: Category) => {
    await setDoc(
      doc(db, 'categories', cat.id),
      { ...cat, isActive: !cat.isActive },
      { merge: true }
    );
    await onRefresh();
  };

  if (section === 'categories') {
    return (
      <div className="space-y-8">
        <form
          onSubmit={handleAddCategory}
          className="border border-[#E5E5E5] bg-[#F6F6F4] p-6 grid grid-cols-1 sm:grid-cols-5 gap-4 items-end"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Category Name (EN)</label>
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#E5E5E5] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Name (বাংলা)</label>
            <input
              type="text"
              value={catNameBn}
              onChange={(e) => setCatNameBn(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#E5E5E5] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Line Icon</label>
            <select
              value={catIcon}
              onChange={(e) => setCatIcon(e.target.value as CategoryIconKey)}
              className="w-full px-3 py-2 bg-white border border-[#E5E5E5] text-sm"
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
              className="w-full px-3 py-2 bg-white border border-[#E5E5E5] text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 bg-[#0B0B0B] text-white text-xs tracking-[0.18em] uppercase font-semibold h-[38px]"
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
              <button
                type="button"
                onClick={() => handleToggleCategory(cat)}
                className={`px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] border ${
                  cat.isActive
                    ? 'bg-[#0B0B0B] text-white border-[#0B0B0B]'
                    : 'bg-white text-[#767676] border-[#E5E5E5]'
                }`}
              >
                {cat.isActive ? 'Visible' : 'Hidden'}
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'inventory') {
    return (
      <div className="border border-[#E5E5E5] bg-white overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E5E5E5] bg-[#F6F6F4] text-[11px] tracking-[0.18em] uppercase text-[#5C5C5C]">
              <th className="p-4">Product</th>
              <th className="p-4">SKU</th>
              <th className="p-4">Category</th>
              <th className="p-4">Stock Level</th>
              <th className="p-4">Quick Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E5E5] text-sm">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="p-4 font-medium">{p.name}</td>
                <td className="p-4 text-xs text-[#5C5C5C] tabular-nums">{p.sku}</td>
                <td className="p-4 text-xs">{p.category}</td>
                <td className="p-4 tabular-nums">
                  <span
                    className={`px-2.5 py-1 text-xs font-semibold ${
                      p.stock <= 5
                        ? 'bg-[#0B0B0B] text-white'
                        : 'bg-[#F6F6F4] text-[#0B0B0B] border border-[#E5E5E5]'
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
                      className="p-1.5 border border-[#E5E5E5] hover:border-[#0B0B0B]"
                      aria-label="Decrease stock"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickStockDelta(p, 1)}
                      className="p-1.5 border border-[#E5E5E5] hover:border-[#0B0B0B]"
                      aria-label="Increase stock"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickStockDelta(p, 10)}
                      className="px-2.5 py-1 border border-[#E5E5E5] text-xs hover:border-[#0B0B0B]"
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
    );
  }

  // Products CRUD View
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <p className="text-xs text-[#5C5C5C] tabular-nums">
          {products.length} products in Firestore catalog
        </p>
        <button
          type="button"
          onClick={openNewProduct}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B0B0B] text-white text-xs tracking-[0.18em] uppercase font-semibold"
        >
          <Plus className="w-4 h-4" />
          Add New Product
        </button>
      </div>

      {showProdForm && (
        <form
          onSubmit={handleSaveProduct}
          className="border border-[#0B0B0B] bg-[#F6F6F4] p-6 space-y-5"
        >
          <div className="flex justify-between items-center border-b border-[#E5E5E5] pb-3">
            <h3 className="text-xs tracking-[0.2em] uppercase font-semibold">
              {editingProdId ? 'Edit Product' : 'New ORZEN Product'}
            </h3>
            <button
              type="button"
              onClick={() => setShowProdForm(false)}
              className="text-xs underline"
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
                className="w-full px-3 py-2 bg-white border border-[#E5E5E5] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Name (বাংলা)</label>
              <input
                type="text"
                value={pNameBn}
                onChange={(e) => setPNameBn(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#E5E5E5] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Category *</label>
              <select
                value={pCategory}
                onChange={(e) => setPCategory(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#E5E5E5] text-sm"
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
                className="w-full px-3 py-2 bg-white border border-[#E5E5E5] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Sale Price (৳)</label>
              <input
                type="number"
                value={pSale}
                onChange={(e) => setPSale(Number(e.target.value))}
                className="w-full px-3 py-2 bg-white border border-[#E5E5E5] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Stock Qty *</label>
              <input
                type="number"
                required
                value={pStock}
                onChange={(e) => setPStock(Number(e.target.value))}
                className="w-full px-3 py-2 bg-white border border-[#E5E5E5] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">SKU *</label>
              <input
                type="text"
                required
                value={pSku}
                onChange={(e) => setPSku(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#E5E5E5] text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Status</label>
              <select
                value={pStatus}
                onChange={(e) => setPStatus(e.target.value as ProductStatus)}
                className="w-full px-3 py-2 bg-white border border-[#E5E5E5] text-sm"
              >
                <option value="active">Active</option>
                <option value="draft">Draft</option>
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
                className="w-full px-3 py-2 bg-white border border-[#E5E5E5] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Colors (comma separated)</label>
              <input
                type="text"
                value={pColors}
                onChange={(e) => setPColors(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#E5E5E5] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <textarea
              rows={2}
              value={pDesc}
              onChange={(e) => setPDesc(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#E5E5E5] text-sm"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium">Product Images (one URL per line or upload)</label>
              <label className="inline-flex items-center gap-2 px-3 py-1.5 border border-[#0B0B0B] bg-white text-xs cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploadingImg ? 'Uploading...' : 'Upload to Firebase Storage'}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
            <textarea
              rows={2}
              placeholder="https://... or /src/assets/images/..."
              value={pImagesText}
              onChange={(e) => setPImagesText(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#E5E5E5] text-xs font-mono"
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
            disabled={saving}
            className="px-6 py-3 bg-[#0B0B0B] text-white text-xs tracking-[0.2em] uppercase font-semibold"
          >
            {saving ? 'Saving...' : 'Save Product'}
          </button>
        </form>
      )}

      <div className="border border-[#E5E5E5] bg-white overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E5E5E5] bg-[#F6F6F4] text-[11px] tracking-[0.18em] uppercase text-[#5C5C5C]">
              <th className="p-4">Piece</th>
              <th className="p-4">Category</th>
              <th className="p-4">Price</th>
              <th className="p-4">Stock</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E5E5] text-sm">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <SmartImage
                      src={p.images?.[0]}
                      alt={p.name}
                      className="w-10 h-12 object-cover border border-[#E5E5E5] shrink-0"
                    />
                    <div>
                      <p className="font-medium">{p.name}</p>
                      <p className="text-xs text-[#767676]">{p.sku}</p>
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
                      className="p-1.5 border border-[#E5E5E5] hover:border-[#0B0B0B]"
                      aria-label="Edit product"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p.id)}
                      className="p-1.5 border border-[#E5E5E5] hover:border-[#0B0B0B]"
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
