import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Check, Loader2, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  createCategory,
  deleteCategory,
  fetchAllCategories,
  updateCategory,
} from '../../services/categoryService';
import { fetchAllProducts } from '../../services/productService';
import { deletePublicAssetByUrl } from '../../services/storageService';
import type { Category } from '../../types/database';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { ImageUploader } from '../../components/admin/ImageUploader';
import { slugify } from '../../utils/formatters';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

interface CategoryFormState {
  name: string;
  slug: string;
  description: string;
  image_url: string;
  display_order: string;
  is_active: boolean;
}

const EMPTY_FORM: CategoryFormState = {
  name: '',
  slug: '',
  description: '',
  image_url: '',
  display_order: '0',
  is_active: true,
};

export default function CategoriesManagement() {
  useDocumentTitle('Categories Management · Admin');

  const [categories, setCategories] = useState<Category[]>([]);
  const [productCounts, setProductCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [unconfigured, setUnconfigured] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [form, setForm] = useState<CategoryFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const newUploadsRef = useRef<Set<string>>(new Set());
  const removedExistingRef = useRef<Set<string>>(new Set());

  async function loadData() {
    setLoading(true);
    setLoadError(null);
    const [catRes, prodRes] = await Promise.all([fetchAllCategories(), fetchAllProducts()]);
    if (catRes.unconfigured || prodRes.unconfigured) {
      setUnconfigured(true);
    } else if (catRes.error || prodRes.error) {
      setLoadError(catRes.error ?? prodRes.error ?? 'Failed to load categories.');
    } else {
      setCategories(catRes.data ?? []);
      const counts: Record<string, number> = {};
      for (const product of prodRes.data ?? []) {
        if (product.category_id) {
          counts[product.category_id] = (counts[product.category_id] ?? 0) + 1;
        }
      }
      setProductCounts(counts);
    }
    setLoading(false);
  }

  useEffect(() => {
    void loadData();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        (c.description ?? '').toLowerCase().includes(q)
    );
  }, [categories, search]);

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
    setEditingCategory(null);
    setSlugTouched(false);
    setForm({
      ...EMPTY_FORM,
      display_order: String(categories.length + 1),
    });
    setFormError(null);
    setEditorOpen(true);
  }

  function openEdit(category: Category) {
    newUploadsRef.current.clear();
    removedExistingRef.current.clear();
    setEditingCategory(category);
    setSlugTouched(true);
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description ?? '',
      image_url: category.image_url ?? '',
      display_order: String(category.display_order ?? 0),
      is_active: category.is_active,
    });
    setFormError(null);
    setEditorOpen(true);
  }

  function closeEditor(discardUploads = true) {
    if (discardUploads && newUploadsRef.current.size > 0) {
      for (const url of newUploadsRef.current) {
        void deletePublicAssetByUrl('site-assets', url);
      }
    }
    newUploadsRef.current.clear();
    removedExistingRef.current.clear();
    setEditorOpen(false);
    setEditingCategory(null);
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);

    const name = form.name.trim();
    const slug = slugify(form.slug.trim() || name);
    const displayOrder = Number(form.display_order);

    if (name.length < 2) {
      setFormError('Category name must be at least 2 characters.');
      return;
    }
    if (!slug) {
      setFormError('Please provide a valid URL slug.');
      return;
    }
    const duplicate = categories.find(
      (c) => c.slug.toLowerCase() === slug.toLowerCase() && c.id !== editingCategory?.id
    );
    if (duplicate) {
      setFormError(`The slug "${slug}" is already used by "${duplicate.name}".`);
      return;
    }
    if (!Number.isFinite(displayOrder)) {
      setFormError('Sort order must be a valid number.');
      return;
    }

    setSaving(true);
    const payload = {
      name,
      slug,
      description: form.description.trim() || null,
      image_url: form.image_url.trim() || null,
      display_order: Math.trunc(displayOrder),
      is_active: form.is_active,
    };

    const res = editingCategory
      ? await updateCategory(editingCategory.id, payload)
      : await createCategory(payload);

    setSaving(false);

    if (res.error || !res.data) {
      setFormError(res.error ?? 'Failed to save category.');
      return;
    }

    for (const oldUrl of removedExistingRef.current) {
      void deletePublicAssetByUrl('site-assets', oldUrl);
    }

    const saved = res.data;
    setCategories((prev) => {
      const next = editingCategory
        ? prev.map((c) => (c.id === saved.id ? saved : c))
        : [...prev, saved];
      return [...next].sort(
        (a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name)
      );
    });
    flashNotice(editingCategory ? `Updated "${saved.name}".` : `Created "${saved.name}".`);
    closeEditor(false);
  }

  async function handleToggleActive(category: Category) {
    setTogglingId(category.id);
    setActionError(null);
    const res = await updateCategory(category.id, { is_active: !category.is_active });
    setTogglingId(null);
    if (res.error || !res.data) {
      setActionError(res.error ?? 'Failed to update category status.');
      return;
    }
    setCategories((prev) => prev.map((c) => (c.id === category.id ? res.data! : c)));
    flashNotice(`"${category.name}" is now ${res.data.is_active ? 'active' : 'hidden'}.`);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionError(null);
    const res = await deleteCategory(deleteTarget.id);
    setDeleting(false);

    if (res.error) {
      setActionError(res.error);
      setDeleteTarget(null);
      return;
    }

    if (deleteTarget.image_url) {
      void deletePublicAssetByUrl('site-assets', deleteTarget.image_url);
    }

    setCategories((prev) => prev.filter((c) => c.id !== deleteTarget.id));
    flashNotice(`Deleted "${deleteTarget.name}".`);
    setDeleteTarget(null);
  }

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DEDAD0] pb-6">
        <div>
          <p className="text-xs tracking-[0.12em] uppercase text-[#174B38] font-medium mb-2">
            Storefront Structure
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#292B26]">
            Categories Management
          </h1>
          <p className="mt-2 text-sm text-[#5C5E56] leading-relaxed max-w-2xl">
            Organize bouquet and gift collections, control navigation order, and safely protect
            categories that still have assigned products.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          disabled={unconfigured || loading}
          className="inline-flex items-center gap-2 h-10 px-5 text-sm font-medium bg-[#174B38] text-[#F7F4EC] hover:bg-[#10382A] disabled:opacity-50 transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Category</span>
        </button>
      </div>

      {unconfigured && (
        <SupabaseNotice
          title="Supabase Connection Required"
          message="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to manage product categories."
        />
      )}
      {loadError && <SupabaseNotice title="Unable to Load Categories" message={loadError} variant="error" />}
      {actionError && <SupabaseNotice title="Action Blocked" message={actionError} variant="error" />}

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
          <div className="bg-white border border-[#DEDAD0] p-4">
            <div className="relative max-w-md">
              <Search
                className="w-4 h-4 text-[#5C5E56] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search categories…"
                aria-label="Search categories"
                className="w-full h-10 pl-9 pr-3 text-sm bg-[#F7F4EC]/40 border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
              />
            </div>
          </div>

          <div className="bg-white border border-[#DEDAD0] overflow-x-auto">
            {loading ? (
              <div className="p-10 flex items-center justify-center gap-2 text-sm text-[#5C5E56]">
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Loading categories…</span>
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="font-display text-2xl text-[#292B26]">No categories found</p>
                <p className="text-sm text-[#5C5E56]">
                  {categories.length === 0
                    ? 'Create categories to organize your Shop filters and homepage sections.'
                    : 'No categories match your search query.'}
                </p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-[#DEDAD0] bg-[#F7F4EC]/60 text-[11px] uppercase tracking-[0.08em] text-[#5C5E56]">
                    <th className="py-3 px-4 font-medium">Category</th>
                    <th className="py-3 px-4 font-medium">Products</th>
                    <th className="py-3 px-4 font-medium">Order</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DEDAD0]/70 text-sm">
                  {filtered.map((category) => {
                    const count = productCounts[category.id] ?? 0;
                    return (
                      <tr key={category.id} className="hover:bg-[#F7F4EC]/35">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-11 h-11 shrink-0 bg-[#F7F4EC] border border-[#DEDAD0] overflow-hidden">
                              {category.image_url ? (
                                <img
                                  src={category.image_url}
                                  alt={category.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[10px] text-[#5C5E56]">
                                  —
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-[#292B26] truncate">{category.name}</p>
                              <p className="font-mono text-[11px] text-[#5C5E56] truncate">
                                /{category.slug}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#292B26] tabular-nums">
                          {count}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#5C5E56] tabular-nums">
                          {category.display_order}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            disabled={togglingId === category.id}
                            onClick={() => void handleToggleActive(category)}
                            className={`px-2 py-1 text-[11px] font-medium border transition-colors ${
                              category.is_active
                                ? 'border-[#174B38]/40 bg-[#DCE6D9]/60 text-[#174B38]'
                                : 'border-[#DEDAD0] bg-[#F7F4EC] text-[#5C5E56]'
                            }`}
                          >
                            {category.is_active ? 'Active' : 'Hidden'}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEdit(category)}
                              className="inline-flex items-center gap-1 h-8 px-2.5 text-xs border border-[#DEDAD0] text-[#292B26] hover:bg-[#F7F4EC]"
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(category)}
                              aria-label={`Delete ${category.name}`}
                              className="inline-flex items-center justify-center w-8 h-8 border border-[#DEDAD0] text-[#9E3F3F] hover:bg-[#9E3F3F]/10"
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
        </>
      )}

      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="category-modal-title"
          className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto p-4 sm:p-6 bg-[#292B26]/55"
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-xl bg-white border border-[#DEDAD0] shadow-xl my-8"
          >
            <div className="px-6 py-4 border-b border-[#DEDAD0] flex items-center justify-between gap-4">
              <h2
                id="category-modal-title"
                className="font-display text-2xl font-medium text-[#292B26]"
              >
                {editingCategory ? 'Edit Category' : 'Add Category'}
              </h2>
              <button
                type="button"
                onClick={() => closeEditor(true)}
                className="p-1 text-[#5C5E56] hover:text-[#292B26]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 space-y-4">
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
                  <label className="block text-xs font-medium text-[#292B26]">Name *</label>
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
                    placeholder="e.g., Fresh Bouquets"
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
                    placeholder="fresh-bouquets"
                    className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#292B26]">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Optional short description for this collection"
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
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

                <label className="inline-flex items-center gap-2 text-sm text-[#292B26] cursor-pointer sm:pt-5">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm((prev) => ({ ...prev, is_active: e.target.checked }))}
                    className="w-4 h-4 accent-[#174B38]"
                  />
                  <span>Active on Website</span>
                </label>
              </div>

              <div className="border-t border-[#DEDAD0] pt-4">
                <ImageUploader
                  label="Category Image (optional)"
                  bucket="site-assets"
                  folder="categories"
                  values={form.image_url ? [form.image_url] : []}
                  onChange={(urls) => setForm((prev) => ({ ...prev, image_url: urls[0] ?? '' }))}
                  onTrackNewUpload={(url) => newUploadsRef.current.add(url)}
                  onMarkRemovedExisting={(url) => removedExistingRef.current.add(url)}
                />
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
                <span>{editingCategory ? 'Save Changes' : 'Create Category'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Category?"
        description={
          deleteTarget && (productCounts[deleteTarget.id] ?? 0) > 0 ? (
            <>
              <strong className="text-[#9E3F3F]">
                {productCounts[deleteTarget.id]} product
                {productCounts[deleteTarget.id] === 1 ? ' is' : 's are'} assigned to{' '}
                {deleteTarget.name}.
              </strong>{' '}
              Deletion will be blocked until those products are reassigned or removed.
            </>
          ) : (
            <>
              Remove <strong className="text-[#292B26]">{deleteTarget?.name}</strong> from your
              storefront categories?
            </>
          )
        }
        confirmLabel="Delete Category"
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
