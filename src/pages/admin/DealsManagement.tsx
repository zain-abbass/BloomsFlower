import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  createDeal,
  deleteDeal,
  fetchAllDeals,
  isDealWithinWindow,
  updateDeal,
} from '../../services/dealService';
import { deletePublicAssetByUrl } from '../../services/storageService';
import type { Deal, DiscountType } from '../../types/database';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { ImageUploader } from '../../components/admin/ImageUploader';
import { formatPKR, formatShortDate } from '../../utils/formatters';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

const DISCOUNT_TYPES: { value: DiscountType; label: string }[] = [
  { value: 'percentage', label: 'Percentage Off (%)' },
  { value: 'fixed_amount', label: 'Fixed Amount Off (PKR)' },
  { value: 'bundle', label: 'Bundle / Package Offer' },
  { value: 'free_delivery', label: 'Free Delivery' },
];

interface DealFormState {
  title: string;
  description: string;
  image_url: string;
  discount_type: DiscountType;
  discount_value: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
}

const EMPTY_FORM: DealFormState = {
  title: '',
  description: '',
  image_url: '',
  discount_type: 'percentage',
  discount_value: '',
  start_date: '',
  end_date: '',
  is_active: true,
};

function toDateInputValue(iso: string | null): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

function getDealStatus(deal: Deal): { label: string; className: string } {
  if (!deal.is_active) {
    return { label: 'Disabled', className: 'border-[#DEDAD0] bg-[#F7F4EC] text-[#5C5E56]' };
  }
  const now = Date.now();
  if (deal.start_date && new Date(deal.start_date).getTime() > now) {
    return {
      label: 'Scheduled',
      className: 'border-[#B98272]/50 bg-[#B98272]/15 text-[#8A5647]',
    };
  }
  if (deal.end_date) {
    const endMs = new Date(`${deal.end_date.slice(0, 10)}T23:59:59`).getTime();
    if (Number.isFinite(endMs) && endMs < now) {
      return { label: 'Expired', className: 'border-[#9E3F3F]/30 bg-[#9E3F3F]/10 text-[#9E3F3F]' };
    }
  }
  return isDealWithinWindow(deal, now)
    ? { label: 'Active', className: 'border-[#174B38]/40 bg-[#DCE6D9]/60 text-[#174B38]' }
    : { label: 'Inactive', className: 'border-[#DEDAD0] bg-[#F7F4EC] text-[#5C5E56]' };
}

function formatDiscountSummary(deal: Deal): string {
  if (deal.discount_type === 'free_delivery') return 'Free Delivery';
  if (deal.discount_type === 'bundle') return 'Bundle Offer';
  if (deal.discount_type === 'percentage') {
    return deal.discount_value !== null ? `${deal.discount_value}% Off` : 'Percentage Off';
  }
  return deal.discount_value !== null ? `${formatPKR(deal.discount_value)} Off` : 'Fixed Discount';
}

export default function DealsManagement() {
  useDocumentTitle('Deals & Offers · Admin');

  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [unconfigured, setUnconfigured] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingDeal, setEditingDeal] = useState<Deal | null>(null);
  const [form, setForm] = useState<DealFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Deal | null>(null);
  const [deleting, setDeleting] = useState(false);

  const newUploadsRef = useRef<Set<string>>(new Set());
  const removedExistingRef = useRef<Set<string>>(new Set());

  async function loadDeals() {
    setLoading(true);
    setLoadError(null);
    const res = await fetchAllDeals();
    if (res.unconfigured) {
      setUnconfigured(true);
    } else if (res.error) {
      setLoadError(res.error);
    } else {
      setDeals(res.data ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    void loadDeals();
  }, []);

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
    setEditingDeal(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setEditorOpen(true);
  }

  function openEdit(deal: Deal) {
    newUploadsRef.current.clear();
    removedExistingRef.current.clear();
    setEditingDeal(deal);
    setForm({
      title: deal.title,
      description: deal.description ?? '',
      image_url: deal.image_url ?? '',
      discount_type: deal.discount_type,
      discount_value: deal.discount_value !== null ? String(deal.discount_value) : '',
      start_date: toDateInputValue(deal.start_date),
      end_date: toDateInputValue(deal.end_date),
      is_active: deal.is_active,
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
    setEditingDeal(null);
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);

    const title = form.title.trim();
    if (title.length < 2) {
      setFormError('Offer title must be at least 2 characters.');
      return;
    }

    const needsValue =
      form.discount_type === 'percentage' || form.discount_type === 'fixed_amount';
    let parsedValue: number | null = null;
    if (needsValue) {
      if (form.discount_value.trim() === '') {
        setFormError('Please enter a discount value for this offer type.');
        return;
      }
      parsedValue = Number(form.discount_value);
      if (!Number.isFinite(parsedValue) || parsedValue < 0) {
        setFormError('Discount value must be 0 or greater.');
        return;
      }
      if (form.discount_type === 'percentage' && parsedValue > 100) {
        setFormError('Percentage discount cannot exceed 100%.');
        return;
      }
    }

    if (form.start_date && form.end_date && form.end_date < form.start_date) {
      setFormError('End date cannot be earlier than the start date.');
      return;
    }

    setSaving(true);
    const payload = {
      title,
      description: form.description.trim() || null,
      image_url: form.image_url.trim() || null,
      discount_type: form.discount_type,
      discount_value: parsedValue,
      start_date: form.start_date ? new Date(`${form.start_date}T00:00:00Z`).toISOString() : null,
      end_date: form.end_date ? new Date(`${form.end_date}T23:59:59Z`).toISOString() : null,
      is_active: form.is_active,
    };

    const res = editingDeal
      ? await updateDeal(editingDeal.id, payload)
      : await createDeal(payload);
    setSaving(false);

    if (res.error || !res.data) {
      setFormError(res.error ?? 'Failed to save deal.');
      return;
    }

    for (const oldUrl of removedExistingRef.current) {
      void deletePublicAssetByUrl('site-assets', oldUrl);
    }

    const saved = res.data;
    setDeals((prev) =>
      editingDeal ? prev.map((d) => (d.id === saved.id ? saved : d)) : [saved, ...prev]
    );
    flashNotice(editingDeal ? `Updated "${saved.title}".` : `Created "${saved.title}".`);
    closeEditor(false);
  }

  async function handleToggleActive(deal: Deal) {
    setTogglingId(deal.id);
    setActionError(null);
    const res = await updateDeal(deal.id, { is_active: !deal.is_active });
    setTogglingId(null);
    if (res.error || !res.data) {
      setActionError(res.error ?? 'Failed to update deal status.');
      return;
    }
    setDeals((prev) => prev.map((d) => (d.id === deal.id ? res.data! : d)));
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionError(null);
    const res = await deleteDeal(deleteTarget.id);
    setDeleting(false);

    if (res.error) {
      setActionError(res.error);
      setDeleteTarget(null);
      return;
    }

    if (deleteTarget.image_url) {
      void deletePublicAssetByUrl('site-assets', deleteTarget.image_url);
    }

    setDeals((prev) => prev.filter((d) => d.id !== deleteTarget.id));
    flashNotice(`Deleted "${deleteTarget.title}".`);
    setDeleteTarget(null);
  }

  const showDiscountValue =
    form.discount_type === 'percentage' || form.discount_type === 'fixed_amount';

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DEDAD0] pb-6">
        <div>
          <p className="text-xs tracking-[0.12em] uppercase text-[#174B38] font-medium mb-2">
            Seasonal Promotions
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#292B26]">
            Deals &amp; Offers
          </h1>
          <p className="mt-2 text-sm text-[#5C5E56] leading-relaxed max-w-2xl">
            Highlight limited-time discounts, bundles, and free-delivery promotions. Only active
            offers within their scheduled dates appear on the storefront.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          disabled={unconfigured || loading}
          className="inline-flex items-center gap-2 h-10 px-5 text-sm font-medium bg-[#174B38] text-[#F7F4EC] hover:bg-[#10382A] disabled:opacity-50 transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Deal</span>
        </button>
      </div>

      {unconfigured && (
        <SupabaseNotice
          title="Supabase Connection Required"
          message="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to manage promotional deals."
        />
      )}
      {loadError && <SupabaseNotice title="Unable to Load Deals" message={loadError} variant="error" />}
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
        <div className="bg-white border border-[#DEDAD0] overflow-x-auto">
          {loading ? (
            <div className="p-10 flex items-center justify-center gap-2 text-sm text-[#5C5E56]">
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Loading deals…</span>
            </div>
          ) : deals.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="font-display text-2xl text-[#292B26]">No deals created yet</p>
              <p className="text-sm text-[#5C5E56]">
                Add Eid, Valentine&apos;s, Anniversary, or Wedding Package offers to showcase on the
                homepage.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-[#DEDAD0] bg-[#F7F4EC]/60 text-[11px] uppercase tracking-[0.08em] text-[#5C5E56]">
                  <th className="py-3 px-4 font-medium">Offer</th>
                  <th className="py-3 px-4 font-medium">Discount</th>
                  <th className="py-3 px-4 font-medium">Schedule</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DEDAD0]/70 text-sm">
                {deals.map((deal) => {
                  const status = getDealStatus(deal);
                  return (
                    <tr key={deal.id} className="hover:bg-[#F7F4EC]/35">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 shrink-0 bg-[#F7F4EC] border border-[#DEDAD0] overflow-hidden">
                            {deal.image_url ? (
                              <img
                                src={deal.image_url}
                                alt={deal.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[10px] text-[#5C5E56]">
                                —
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-[#292B26] truncate max-w-[240px]">
                              {deal.title}
                            </p>
                            {deal.description && (
                              <p className="text-xs text-[#5C5E56] truncate max-w-[260px]">
                                {deal.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#292B26]">
                        {formatDiscountSummary(deal)}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#5C5E56]">
                        {deal.start_date || deal.end_date ? (
                          <span>
                            {deal.start_date ? formatShortDate(deal.start_date) : 'Now'} →{' '}
                            {deal.end_date ? formatShortDate(deal.end_date) : 'Ongoing'}
                          </span>
                        ) : (
                          <span>Ongoing</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          disabled={togglingId === deal.id}
                          onClick={() => void handleToggleActive(deal)}
                          className={`px-2 py-1 text-[11px] font-medium border ${status.className}`}
                        >
                          {status.label}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(deal)}
                            className="inline-flex items-center gap-1 h-8 px-2.5 text-xs border border-[#DEDAD0] text-[#292B26] hover:bg-[#F7F4EC]"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(deal)}
                            aria-label={`Delete ${deal.title}`}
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
      )}

      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="deal-modal-title"
          className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto p-4 sm:p-6 bg-[#292B26]/55"
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-xl bg-white border border-[#DEDAD0] shadow-xl my-8"
          >
            <div className="px-6 py-4 border-b border-[#DEDAD0] flex items-center justify-between">
              <h2
                id="deal-modal-title"
                className="font-display text-2xl font-medium text-[#292B26]"
              >
                {editingDeal ? 'Edit Deal' : 'Add New Deal'}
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

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#292B26]">Offer Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g., Anniversary Rose & Chocolate Combo"
                  className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#292B26]">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Explain what is included and any delivery or booking note…"
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">Discount Type</label>
                  <select
                    value={form.discount_type}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        discount_type: e.target.value as DiscountType,
                      }))
                    }
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  >
                    {DISCOUNT_TYPES.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {showDiscountValue && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#292B26]">
                      {form.discount_type === 'percentage' ? 'Percentage (0–100) *' : 'Amount (PKR) *'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={form.discount_type === 'percentage' ? 100 : undefined}
                      step="any"
                      value={form.discount_value}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, discount_value: e.target.value }))
                      }
                      className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">
                    Start Date (optional)
                  </label>
                  <input
                    type="date"
                    value={form.start_date}
                    onChange={(e) => setForm((prev) => ({ ...prev, start_date: e.target.value }))}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">
                    End Date (optional)
                  </label>
                  <input
                    type="date"
                    value={form.end_date}
                    onChange={(e) => setForm((prev) => ({ ...prev, end_date: e.target.value }))}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-[#292B26] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm((prev) => ({ ...prev, is_active: e.target.checked }))}
                  className="w-4 h-4 accent-[#174B38]"
                />
                <span>Active (Display when within scheduled dates)</span>
              </label>

              <div className="border-t border-[#DEDAD0] pt-4">
                <ImageUploader
                  label="Offer Banner Image (optional)"
                  bucket="site-assets"
                  folder="deals"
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
                className="h-10 px-4 text-sm font-medium border border-[#DEDAD0] bg-white text-[#292B26] hover:bg-[#F7F4EC]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 h-10 px-6 text-sm font-medium bg-[#174B38] text-[#F7F4EC] hover:bg-[#10382A] disabled:opacity-50"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>{editingDeal ? 'Save Changes' : 'Create Deal'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Deal?"
        description={
          <>
            Remove <strong className="text-[#292B26]">{deleteTarget?.title}</strong> from Deals
            &amp; Offers?
          </>
        }
        confirmLabel="Delete Deal"
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
