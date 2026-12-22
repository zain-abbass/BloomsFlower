import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  createProduct,
  deleteProduct,
  fetchAllProducts,
  updateProduct,
} from '../../services/productService';
import { fetchAllCategories } from '../../services/categoryService';
import { deletePublicAssetByUrl } from '../../services/storageService';
import type { Category, Product, StockStatus } from '../../types/database';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { ImageUploader } from '../../components/admin/ImageUploader';
import { formatPKR, slugify } from '../../utils/formatters';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

const PAGE_SIZE = 10;

const STOCK_OPTIONS: { value: StockStatus; label: string }[] = [
  { value: 'in_stock', label: 'In Stock' },
  { value: 'low_stock', label: 'Low Stock' },
  { value: 'made_to_order', label: 'Made to Order' },
  { value: 'out_of_stock', label: 'Out of Stock' },
];

interface ProductFormState {
  name: string;
  slug: string;
  category_id: string;
  short_description: string;
  description: string;
  price: string;
  compare_at_price: string;
  stock_status: StockStatus;
  display_order: string;
  images: string[];
  is_active: boolean;
  is_available: boolean;
  is_featured: boolean;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  slug: '',
  category_id: '',
  short_description: '',
  description: '',
  price: '',
  compare_at_price: '',
  stock_status: 'in_stock',
  display_order: '0',
  images: [],
  is_active: true,
  is_available: true,
  is_featured: false,
};

export default function ProductsManagement() {
  useDocumentTitle('Products Management · Admin');

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [unconfigured, setUnconfigured] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'hidden' | 'featured'>('all');
  const [page, setPage] = useState(1);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const newUploadsRef = useRef<Set<string>>(new Set());
  const removedExistingRef = useRef<Set<string>>(new Set());

  async function loadAll() {
    setLoading(true);
    setLoadError(null);
    const [prodRes, catRes] = await Promise.all([fetchAllProducts(), fetchAllCategories()]);

    if (prodRes.unconfigured || catRes.unconfigured) {
      setUnconfigured(true);
    } else if (prodRes.error || catRes.error) {
      setLoadError(prodRes.error ?? catRes.error ?? 'Failed to load catalog.');
    } else {
      setProducts(prodRes.data ?? []);
      setCategories(catRes.data ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    void loadAll();
  }, []);

  const categoryNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categories) map.set(c.id, c.name);
    return map;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all') {
        if (categoryFilter === 'uncategorized') {
          if (p.category_id) return false;
        } else if (p.category_id !== categoryFilter) {
          return false;
        }
      }
      if (statusFilter === 'active' && !p.is_active) return false;
      if (statusFilter === 'hidden' && p.is_active) return false;
      if (statusFilter === 'featured' && !p.is_featured) return false;
      if (q) {
        const catName = p.category_id ? categoryNameById.get(p.category_id) ?? '' : '';
        return (
          p.name.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          catName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, categoryFilter, statusFilter, search, categoryNameById]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, safePage]);

  useEffect(() => {
    setPage(1);
  }, [search, categoryFilter, statusFilter]);

  function flashNotice(message: string) {
    setActionError(null);
    setNotice(message);
    window.setTimeout(() => {
      setNotice((prev) => (prev === message ? null : prev));
    }, 3500);
  }

  function openCreate() {
    newUploadsRef.current.clear();
    removedExistingRef.current.clear();
    setEditingProduct(null);
    setSlugTouched(false);
    setForm(EMPTY_FORM);
    setFormError(null);
    setEditorOpen(true);
  }

  function openEdit(product: Product) {
    newUploadsRef.current.clear();
    removedExistingRef.current.clear();
    setEditingProduct(product);
    setSlugTouched(true);
    setForm({
      name: product.name,
      slug: product.slug,
      category_id: product.category_id ?? '',
      short_description: product.short_description ?? '',
      description: product.description ?? '',
      price: String(product.price),
      compare_at_price: product.compare_at_price !== null ? String(product.compare_at_price) : '',
      stock_status: product.stock_status,
      display_order: String(product.display_order ?? 0),
      images: Array.isArray(product.images) ? [...product.images] : [],
      is_active: product.is_active,
      is_available: product.is_available,
      is_featured: product.is_featured,
    });
    setFormError(null);
    setEditorOpen(true);
  }

  function closeEditor(discardUploads = true) {
    if (discardUploads && newUploadsRef.current.size > 0) {
      for (const url of newUploadsRef.current) {
        void deletePublicAssetByUrl('product-images', url);
      }
    }
    newUploadsRef.current.clear();
    removedExistingRef.current.clear();
    setEditorOpen(false);
    setEditingProduct(null);
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);

    const name = form.name.trim();
    const slug = slugify(form.slug.trim() || name);
    const price = Number(form.price);
    const compareAt =
      form.compare_at_price.trim() === '' ? null : Number(form.compare_at_price);
    const displayOrder = Number(form.display_order);

    if (name.length < 2) {
      setFormError('Product name must be at least 2 characters.');
      return;
    }
    if (!slug) {
      setFormError('Please provide a valid URL slug.');
      return;
    }
    const duplicate = products.find(
      (p) => p.slug.toLowerCase() === slug.toLowerCase() && p.id !== editingProduct?.id
    );
    if (duplicate) {
      setFormError(`The slug "${slug}" is already used by "${duplicate.name}".`);
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setFormError('Price must be a valid number of 0 or greater.');
      return;
    }
    if (compareAt !== null && (!Number.isFinite(compareAt) || compareAt < 0)) {
      setFormError('Compare-at price must be a valid number of 0 or greater.');
      return;
    }
    if (compareAt !== null && compareAt <= price) {
      setFormError('Compare-at price must be greater than the selling price (or left blank).');
      return;
    }
    if (!Number.isFinite(displayOrder)) {
      setFormError('Display order must be a valid number.');
      return;
    }

    setSaving(true);
    const payload = {
      name,
      slug,
      category_id: form.category_id || null,
      short_description: form.short_description.trim() || null,
      description: form.description.trim() || null,
      price,
      compare_at_price: compareAt,
      stock_status: form.stock_status,
      display_order: Math.trunc(displayOrder),
      images: form.images,
      is_active: form.is_active,
      is_available: form.is_available,
      is_featured: form.is_featured,
    };

    const res = editingProduct
      ? await updateProduct(editingProduct.id, payload)
      : await createProduct(payload);

    setSaving(false);

    if (res.error || !res.data) {
      setFormError(res.error ?? 'Could not save product.');
      return;
    }

    // Safely remove old DB images from storage only after successful DB save.
    for (const oldUrl of removedExistingRef.current) {
      void deletePublicAssetByUrl('product-images', oldUrl);
    }

    const saved = res.data;
    setProducts((prev) =>
      editingProduct
        ? prev.map((p) => (p.id === saved.id ? saved : p))
        : [saved, ...prev]
    );
    flashNotice(editingProduct ? `Updated "${saved.name}".` : `Created "${saved.name}".`);
    closeEditor(false);
  }

  async function handleQuickToggle(product: Product, field: 'is_active' | 'is_featured') {
    setTogglingId(`${product.id}-${field}`);
    setActionError(null);
    const res = await updateProduct(product.id, { [field]: !product[field] });
    setTogglingId(null);
    if (res.error || !res.data) {
      setActionError(res.error ?? 'Failed to update product status.');
      return;
    }
    setProducts((prev) => prev.map((p) => (p.id === product.id ? res.data! : p)));
    flashNotice(
      field === 'is_active'
        ? `"${product.name}" is now ${res.data.is_active ? 'active on the storefront' : 'hidden'}.`
        : `"${product.name}" ${res.data.is_featured ? 'marked as featured' : 'removed from featured'}.`
    );
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionError(null);
    const res = await deleteProduct(deleteTarget.id);
    setDeleting(false);

    if (res.error) {
      setActionError(res.error);
      setDeleteTarget(null);
      return;
    }

    for (const url of deleteTarget.images ?? []) {
      void deletePublicAssetByUrl('product-images', url);
    }

    setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
    flashNotice(`Deleted "${deleteTarget.name}".`);
    setDeleteTarget(null);
  }

  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DEDAD0] pb-6">
        <div>
          <p className="text-xs tracking-[0.12em] uppercase text-[#174B38] font-medium mb-2">
            Storefront Catalog
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#292B26]">
            Products Management
          </h1>
          <p className="mt-2 text-sm text-[#5C5E56] leading-relaxed max-w-2xl">
            Add bouquets, gift hampers, and floral arrangements, upload photos to Supabase Storage,
            and control visibility across the shop.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          disabled={unconfigured || loading}
          className="inline-flex items-center gap-2 h-10 px-5 text-sm font-medium bg-[#174B38] text-[#F7F4EC] hover:bg-[#10382A] disabled:opacity-50 transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Product</span>
        </button>
      </div>

      {unconfigured && (
        <SupabaseNotice
          title="Supabase Connection Required"
          message="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to manage catalog products."
        />
      )}

      {loadError && <SupabaseNotice title="Unable to Load Products" message={loadError} variant="error" />}
      {actionError && <SupabaseNotice title="Action Failed" message={actionError} variant="error" />}

      {notice && (
        <div
          role="status"
          className="flex items-center gap-2 border border-[#174B38]/30 bg-[#DCE6D9]/60 px-4 py-3 text-sm text-[#174B38]"
        >
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {!unconfigured && !loadError && (
        <>
          {/* Filter Bar */}
          <div className="bg-white border border-[#DEDAD0] p-4 flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#5C5E56] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, slug, or category…"
                aria-label="Search products"
                className="w-full h-10 pl-9 pr-3 text-sm bg-[#F7F4EC]/40 border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
            >
              <option value="all">All Categories</option>
              <option value="uncategorized">Uncategorized</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | 'active' | 'hidden' | 'featured')
              }
              aria-label="Filter by status"
              className="h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="hidden">Hidden Only</option>
              <option value="featured">Featured Only</option>
            </select>
          </div>

          {/* Product Table */}
          <div className="bg-white border border-[#DEDAD0] overflow-x-auto">
            {loading ? (
              <div className="p-10 flex items-center justify-center gap-2 text-sm text-[#5C5E56]">
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Loading products…</span>
              </div>
            ) : paginatedProducts.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="font-display text-2xl text-[#292B26]">No products found</p>
                <p className="text-sm text-[#5C5E56]">
                  {products.length === 0
                    ? 'Add your first product to start displaying items in the Shop.'
                    : 'Try adjusting your search or filter selections.'}
                </p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="border-b border-[#DEDAD0] bg-[#F7F4EC]/60 text-[11px] uppercase tracking-[0.08em] text-[#5C5E56]">
                    <th className="py-3 px-4 font-medium">Product</th>
                    <th className="py-3 px-4 font-medium">Category</th>
                    <th className="py-3 px-4 font-medium">Price</th>
                    <th className="py-3 px-4 font-medium">Stock</th>
                    <th className="py-3 px-4 font-medium">Order</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DEDAD0]/70 text-sm">
                  {paginatedProducts.map((product) => {
                    const thumb = product.images?.[0];
                    const catName = product.category_id
                      ? categoryNameById.get(product.category_id) ?? '—'
                      : 'Uncategorized';
                    return (
                      <tr key={product.id} className="hover:bg-[#F7F4EC]/35">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-12 h-12 shrink-0 bg-[#F7F4EC] border border-[#DEDAD0] overflow-hidden">
                              {thumb ? (
                                <img
                                  src={thumb}
                                  alt={product.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[10px] text-[#5C5E56]">
                                  No img
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-[#292B26] truncate max-w-[240px]">
                                {product.name}
                              </p>
                              <p className="font-mono text-[11px] text-[#5C5E56] truncate max-w-[240px]">
                                /{product.slug}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[#5C5E56]">{catName}</td>
                        <td className="py-3 px-4 font-mono tabular-nums text-[#292B26]">
                          <div>{formatPKR(product.price)}</div>
                          {product.compare_at_price !== null &&
                            product.compare_at_price > product.price && (
                              <div className="text-[11px] text-[#5C5E56] line-through">
                                {formatPKR(product.compare_at_price)}
                              </div>
                            )}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#5C5E56] capitalize">
                          {product.stock_status.replace(/_/g, ' ')}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#5C5E56] tabular-nums">
                          {product.display_order}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={togglingId === `${product.id}-is_active`}
                              onClick={() => void handleQuickToggle(product, 'is_active')}
                              className={`px-2 py-1 text-[11px] font-medium border transition-colors ${
                                product.is_active
                                  ? 'border-[#174B38]/40 bg-[#DCE6D9]/60 text-[#174B38]'
                                  : 'border-[#DEDAD0] bg-[#F7F4EC] text-[#5C5E56]'
                              }`}
                            >
                              {product.is_active ? 'Active' : 'Hidden'}
                            </button>
                            <button
                              type="button"
                              disabled={togglingId === `${product.id}-is_featured`}
                              onClick={() => void handleQuickToggle(product, 'is_featured')}
                              title={product.is_featured ? 'Remove from featured' : 'Mark as featured'}
                              aria-label={product.is_featured ? 'Remove from featured' : 'Mark as featured'}
                              className={`p-1.5 border transition-colors ${
                                product.is_featured
                                  ? 'border-[#B98272] bg-[#B98272]/15 text-[#8A5647]'
                                  : 'border-[#DEDAD0] text-[#5C5E56] hover:text-[#292B26]'
                              }`}
                            >
                              <Star
                                className="w-3.5 h-3.5"
                                fill={product.is_featured ? 'currentColor' : 'none'}
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEdit(product)}
                              aria-label={`Edit ${product.name}`}
                              className="inline-flex items-center gap-1 h-8 px-2.5 text-xs border border-[#DEDAD0] text-[#292B26] hover:bg-[#F7F4EC] transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(product)}
                              aria-label={`Delete ${product.name}`}
                              className="inline-flex items-center justify-center w-8 h-8 border border-[#DEDAD0] text-[#9E3F3F] hover:bg-[#9E3F3F]/10 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination */}
          {filteredProducts.length > PAGE_SIZE && (
            <div className="flex items-center justify-between gap-4 text-xs text-[#5C5E56]">
              <span>
                Showing {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filteredProducts.length)} of{' '}
                {filteredProducts.length} products
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 h-8 px-3 border border-[#DEDAD0] bg-white text-[#292B26] disabled:opacity-40 hover:bg-[#F7F4EC]"
                >
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Prev</span>
                </button>
                <span className="font-mono px-2">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 h-8 px-3 border border-[#DEDAD0] bg-white text-[#292B26] disabled:opacity-40 hover:bg-[#F7F4EC]"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Create / Edit Modal */}
      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
          className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto p-4 sm:p-6 bg-[#292B26]/55"
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-3xl bg-white border border-[#DEDAD0] shadow-xl my-6"
          >
            <div className="px-6 py-4 border-b border-[#DEDAD0] flex items-center justify-between gap-4">
              <h2
                id="product-modal-title"
                className="font-display text-2xl font-medium text-[#292B26]"
              >
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                aria-label="Close product editor"
                onClick={() => closeEditor(true)}
                className="p-1 text-[#5C5E56] hover:text-[#292B26]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {formError && (
                <p
                  role="alert"
                  className="text-sm text-[#9E3F3F] bg-[#9E3F3F]/8 border border-[#9E3F3F]/20 px-4 py-3"
                >
                  {formError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        name: nextName,
                        slug: slugTouched ? prev.slug : slugify(nextName),
                      }));
                    }}
                    placeholder="e.g., Crimson Velvet Rose Bouquet"
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">URL Slug *</label>
                  <input
                    type="text"
                    required
                    value={form.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setForm((prev) => ({ ...prev, slug: e.target.value }));
                    }}
                    placeholder="crimson-velvet-rose-bouquet"
                    className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">Category</label>
                  <select
                    value={form.category_id}
                    onChange={(e) => setForm((prev) => ({ ...prev, category_id: e.target.value }))}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">Stock Status</label>
                  <select
                    value={form.stock_status}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        stock_status: e.target.value as StockStatus,
                      }))
                    }
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  >
                    {STOCK_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">
                    Price (PKR) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    step="1"
                    value={form.price}
                    onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))}
                    placeholder="3500"
                    className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">
                    Compare-at Price (PKR, optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={form.compare_at_price}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, compare_at_price: e.target.value }))
                    }
                    placeholder="Must exceed selling price"
                    className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="block text-xs font-medium text-[#292B26]">
                    Short Description
                  </label>
                  <input
                    type="text"
                    value={form.short_description}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, short_description: e.target.value }))
                    }
                    placeholder="Brief one-line summary shown on cards and listings"
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="block text-xs font-medium text-[#292B26]">
                    Full Description
                  </label>
                  <textarea
                    rows={4}
                    value={form.description}
                    onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Detailed arrangement description, flowers included, care notes, and wrapping style…"
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">Display Order</label>
                  <input
                    type="number"
                    step="1"
                    value={form.display_order}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, display_order: e.target.value }))
                    }
                    className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
              </div>

              <div className="border-t border-[#DEDAD0] pt-5">
                <ImageUploader
                  label="Product Images"
                  bucket="product-images"
                  folder="catalog"
                  values={form.images}
                  onChange={(images) => setForm((prev) => ({ ...prev, images }))}
                  multiple
                  maxImages={8}
                  onTrackNewUpload={(url) => newUploadsRef.current.add(url)}
                  onMarkRemovedExisting={(url) => removedExistingRef.current.add(url)}
                />
              </div>

              <div className="border-t border-[#DEDAD0] pt-5 flex flex-wrap gap-6">
                <label className="inline-flex items-center gap-2 text-sm text-[#292B26] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm((prev) => ({ ...prev, is_active: e.target.checked }))}
                    className="w-4 h-4 accent-[#174B38]"
                  />
                  <span>Active (Visible on Storefront)</span>
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-[#292B26] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_available}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, is_available: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#174B38]"
                  />
                  <span>Available for Ordering</span>
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-[#292B26] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, is_featured: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#174B38]"
                  />
                  <span>Featured Product</span>
                </label>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#DEDAD0] bg-[#F7F4EC]/50 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => closeEditor(true)}
                className="h-10 px-4 text-sm font-medium border border-[#DEDAD0] bg-white text-[#292B26] hover:bg-[#F7F4EC] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 h-10 px-6 text-sm font-medium bg-[#174B38] text-[#F7F4EC] hover:bg-[#10382A] disabled:opacity-50"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>{editingProduct ? 'Save Changes' : 'Create Product'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product?"
        description={
          <>
            Are you sure you want to permanently remove{' '}
            <strong className="text-[#292B26]">{deleteTarget?.name}</strong> and clean up its
            uploaded images?
          </>
        }
        confirmLabel="Delete Product"
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
