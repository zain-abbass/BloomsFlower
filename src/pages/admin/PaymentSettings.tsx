import { useEffect, useState, type FormEvent } from 'react';
import { Check, Loader2, Save } from 'lucide-react';
import {
  fetchAdminPaymentSettings,
  saveAdminPaymentSetting,
  updateReceiptWhatsAppForAllMethods,
  type PaymentSettingUpdateInput,
} from '../../services/paymentService';
import type { PaymentMethodKey, PaymentSetting } from '../../types/database';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

const DEFAULT_RECEIPT_WHATSAPP = '923061065700';

const DEFAULT_METHOD_TEMPLATES: PaymentSettingUpdateInput[] = [
  {
    payment_method: 'cod',
    is_enabled: true,
    display_name: 'Cash on Delivery',
    payment_instructions:
      'Pay in cash when your flowers or gift hamper are delivered in Daska, Sialkot, or Gujranwala.',
    account_holder_name: null,
    mobile_number: null,
    account_number: null,
    bank_name: null,
    account_title: null,
    iban: null,
    branch_name: null,
    receipt_whatsapp_number: DEFAULT_RECEIPT_WHATSAPP,
    display_order: 1,
  },
  {
    payment_method: 'jazzcash',
    is_enabled: false,
    display_name: 'JazzCash',
    payment_instructions:
      'Send the exact order total to our JazzCash account and share your payment screenshot on WhatsApp.',
    account_holder_name: '',
    mobile_number: '',
    account_number: '',
    bank_name: null,
    account_title: null,
    iban: null,
    branch_name: null,
    receipt_whatsapp_number: DEFAULT_RECEIPT_WHATSAPP,
    display_order: 2,
  },
  {
    payment_method: 'easypaisa',
    is_enabled: false,
    display_name: 'EasyPaisa',
    payment_instructions:
      'Send the exact order total to our EasyPaisa account and share your payment screenshot on WhatsApp.',
    account_holder_name: '',
    mobile_number: '',
    account_number: '',
    bank_name: null,
    account_title: null,
    iban: null,
    branch_name: null,
    receipt_whatsapp_number: DEFAULT_RECEIPT_WHATSAPP,
    display_order: 3,
  },
  {
    payment_method: 'bank_transfer',
    is_enabled: false,
    display_name: 'Bank Transfer',
    payment_instructions:
      'Transfer the exact order total to our business bank account and send the receipt screenshot on WhatsApp.',
    account_holder_name: null,
    mobile_number: null,
    account_number: '',
    bank_name: '',
    account_title: '',
    iban: '',
    branch_name: '',
    receipt_whatsapp_number: DEFAULT_RECEIPT_WHATSAPP,
    display_order: 4,
  },
];

const METHOD_META: Record<PaymentMethodKey, { title: string; subtitle: string }> = {
  cod: {
    title: 'Cash on Delivery (COD)',
    subtitle: 'Payment collected in person upon order delivery.',
  },
  jazzcash: {
    title: 'JazzCash',
    subtitle: 'Manual mobile wallet transfer with screenshot shared via WhatsApp.',
  },
  easypaisa: {
    title: 'EasyPaisa',
    subtitle: 'Manual mobile wallet transfer with screenshot shared via WhatsApp.',
  },
  bank_transfer: {
    title: 'Bank Transfer',
    subtitle: 'Manual bank deposit or online transfer with receipt shared via WhatsApp.',
  },
};

function mergeWithDefaults(rows: PaymentSetting[]): PaymentSettingUpdateInput[] {
  const byKey = new Map(rows.map((r) => [r.payment_method, r]));
  return DEFAULT_METHOD_TEMPLATES.map((tpl) => {
    const existing = byKey.get(tpl.payment_method);
    if (!existing) return tpl;
    return {
      payment_method: existing.payment_method,
      is_enabled: existing.is_enabled,
      display_name: existing.display_name || tpl.display_name,
      payment_instructions: existing.payment_instructions ?? '',
      account_holder_name: existing.account_holder_name ?? '',
      mobile_number: existing.mobile_number ?? '',
      account_number: existing.account_number ?? '',
      bank_name: existing.bank_name ?? '',
      account_title: existing.account_title ?? '',
      iban: existing.iban ?? '',
      branch_name: existing.branch_name ?? '',
      receipt_whatsapp_number: existing.receipt_whatsapp_number || DEFAULT_RECEIPT_WHATSAPP,
      display_order: existing.display_order ?? tpl.display_order,
    };
  });
}

export default function PaymentSettings() {
  useDocumentTitle('Payment Settings · Admin');

  const [methods, setMethods] = useState<PaymentSettingUpdateInput[]>(DEFAULT_METHOD_TEMPLATES);
  const [sharedWhatsApp, setSharedWhatsApp] = useState(DEFAULT_RECEIPT_WHATSAPP);
  const [loading, setLoading] = useState(true);
  const [unconfigured, setUnconfigured] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<PaymentMethodKey | 'whatsapp' | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setLoadError(null);
      const res = await fetchAdminPaymentSettings();
      if (!active) return;

      if (res.unconfigured) {
        setUnconfigured(true);
      } else if (res.error) {
        setLoadError(res.error);
      } else {
        const merged = mergeWithDefaults(res.data ?? []);
        setMethods(merged);
        const firstWa = merged.find((m) => m.receipt_whatsapp_number)?.receipt_whatsapp_number;
        setSharedWhatsApp(firstWa || DEFAULT_RECEIPT_WHATSAPP);
      }
      setLoading(false);
    }

    void load();
    return () => {
      active = false;
    };
  }, []);

  function updateField(
    key: PaymentMethodKey,
    field: keyof PaymentSettingUpdateInput,
    value: string | boolean
  ) {
    setMethods((prev) =>
      prev.map((item) => (item.payment_method === key ? { ...item, [field]: value } : item))
    );
  }

  function showSuccess(message: string) {
    setSaveError(null);
    setSavedNotice(message);
    window.setTimeout(() => {
      setSavedNotice((prev) => (prev === message ? null : prev));
    }, 3000);
  }

  async function handleSaveWhatsApp(event: FormEvent) {
    event.preventDefault();
    setSavingKey('whatsapp');
    setSaveError(null);
    const cleaned = sharedWhatsApp.trim() || DEFAULT_RECEIPT_WHATSAPP;
    const res = await updateReceiptWhatsAppForAllMethods(cleaned);
    setSavingKey(null);
    if (res.error) {
      setSaveError(res.error);
      return;
    }
    setMethods((prev) =>
      prev.map((item) => ({ ...item, receipt_whatsapp_number: cleaned }))
    );
    showSuccess('WhatsApp receipt number updated for all payment methods.');
  }

  async function handleSaveMethod(item: PaymentSettingUpdateInput) {
    setSavingKey(item.payment_method);
    setSaveError(null);
    const res = await saveAdminPaymentSetting({
      ...item,
      receipt_whatsapp_number: sharedWhatsApp.trim() || DEFAULT_RECEIPT_WHATSAPP,
    });
    setSavingKey(null);
    if (res.error) {
      setSaveError(res.error);
      return;
    }
    showSuccess(`${METHOD_META[item.payment_method].title} settings saved.`);
  }

  return (
    <div className="max-w-4xl space-y-8">
      <div className="border-b border-[#DEDAD0] pb-6">
        <p className="text-xs tracking-[0.12em] uppercase text-[#174B38] font-medium mb-2">
          Manual Payment Instructions
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#292B26]">
          Payment Settings
        </h1>
        <p className="mt-2 text-sm text-[#5C5E56] leading-relaxed max-w-2xl">
          Configure which manual payment methods appear at checkout and manage account instructions.
          Disabled methods stay hidden from public visitors. Customers send receipts manually on
          WhatsApp.
        </p>
      </div>

      {unconfigured && (
        <SupabaseNotice
          title="Supabase Connection Required"
          message="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to manage live payment instructions."
        />
      )}

      {loadError && (
        <SupabaseNotice title="Unable to Load Payment Settings" message={loadError} variant="error" />
      )}

      {saveError && (
        <SupabaseNotice title="Save Failed" message={saveError} variant="error" />
      )}

      {savedNotice && (
        <div
          role="status"
          className="flex items-center gap-2 border border-[#174B38]/30 bg-[#DCE6D9]/60 px-4 py-3 text-sm text-[#174B38]"
        >
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{savedNotice}</span>
        </div>
      )}

      {!loading && !unconfigured && !loadError && (
        <>
          {/* Shared WhatsApp Receipt Number */}
          <form
            onSubmit={handleSaveWhatsApp}
            className="border border-[#DEDAD0] bg-white p-6 space-y-4"
          >
            <div>
              <h2 className="font-display text-2xl text-[#292B26]">
                WhatsApp Receipt Number
              </h2>
              <p className="text-xs text-[#5C5E56] mt-1">
                Shown to customers on JazzCash, EasyPaisa, and Bank Transfer instructions so they
                can send payment receipt screenshots directly to you.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={sharedWhatsApp}
                onChange={(e) => setSharedWhatsApp(e.target.value)}
                placeholder={DEFAULT_RECEIPT_WHATSAPP}
                aria-label="WhatsApp receipt number"
                className="flex-1 h-11 px-3.5 text-sm font-mono bg-[#F7F4EC]/50 border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
              />
              <button
                type="submit"
                disabled={savingKey === 'whatsapp'}
                className="inline-flex items-center justify-center gap-2 h-11 px-5 text-sm font-medium text-[#F7F4EC] bg-[#174B38] hover:bg-[#10382A] disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                {savingKey === 'whatsapp' ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="w-4 h-4" aria-hidden="true" />
                )}
                <span>Update Number</span>
              </button>
            </div>
          </form>

          {/* Individual Payment Method Cards */}
          <div className="space-y-6">
            {methods.map((method) => {
              const meta = METHOD_META[method.payment_method];
              const isSaving = savingKey === method.payment_method;
              const isWallet =
                method.payment_method === 'jazzcash' || method.payment_method === 'easypaisa';
              const isBank = method.payment_method === 'bank_transfer';

              return (
                <section
                  key={method.payment_method}
                  className="border border-[#DEDAD0] bg-white p-6 space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DEDAD0] pb-4">
                    <div>
                      <h2 className="font-display text-2xl text-[#292B26]">{meta.title}</h2>
                      <p className="text-xs text-[#5C5E56] mt-0.5">{meta.subtitle}</p>
                    </div>

                    <label className="inline-flex items-center gap-2.5 cursor-pointer select-none shrink-0">
                      <input
                        type="checkbox"
                        checked={method.is_enabled}
                        onChange={(e) =>
                          updateField(method.payment_method, 'is_enabled', e.target.checked)
                        }
                        className="w-4 h-4 accent-[#174B38]"
                      />
                      <span className="text-sm font-medium text-[#292B26]">
                        {method.is_enabled ? 'Enabled at Checkout' : 'Disabled'}
                      </span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="block text-xs font-medium text-[#292B26]">
                        Display Name
                      </label>
                      <input
                        type="text"
                        value={method.display_name}
                        onChange={(e) =>
                          updateField(method.payment_method, 'display_name', e.target.value)
                        }
                        className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                      />
                    </div>

                    {isWallet && (
                      <>
                        <div className="space-y-1.5">
                          <label className="block text-xs font-medium text-[#292B26]">
                            Account Holder Name
                          </label>
                          <input
                            type="text"
                            value={method.account_holder_name ?? ''}
                            onChange={(e) =>
                              updateField(
                                method.payment_method,
                                'account_holder_name',
                                e.target.value
                              )
                            }
                            placeholder="e.g., Account holder name"
                            className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="block text-xs font-medium text-[#292B26]">
                            Mobile Number
                          </label>
                          <input
                            type="text"
                            value={method.mobile_number ?? ''}
                            onChange={(e) =>
                              updateField(method.payment_method, 'mobile_number', e.target.value)
                            }
                            placeholder="03XX XXXXXXX"
                            className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1.5 sm:col-span-2">
                          <label className="block text-xs font-medium text-[#292B26]">
                            Account Number (optional)
                          </label>
                          <input
                            type="text"
                            value={method.account_number ?? ''}
                            onChange={(e) =>
                              updateField(method.payment_method, 'account_number', e.target.value)
                            }
                            className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                          />
                        </div>
                      </>
                    )}

                    {isBank && (
                      <>
                        <div className="space-y-1.5">
                          <label className="block text-xs font-medium text-[#292B26]">
                            Bank Name
                          </label>
                          <input
                            type="text"
                            value={method.bank_name ?? ''}
                            onChange={(e) =>
                              updateField(method.payment_method, 'bank_name', e.target.value)
                            }
                            className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="block text-xs font-medium text-[#292B26]">
                            Account Title
                          </label>
                          <input
                            type="text"
                            value={method.account_title ?? ''}
                            onChange={(e) =>
                              updateField(method.payment_method, 'account_title', e.target.value)
                            }
                            className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="block text-xs font-medium text-[#292B26]">
                            Account Number
                          </label>
                          <input
                            type="text"
                            value={method.account_number ?? ''}
                            onChange={(e) =>
                              updateField(method.payment_method, 'account_number', e.target.value)
                            }
                            className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="block text-xs font-medium text-[#292B26]">IBAN</label>
                          <input
                            type="text"
                            value={method.iban ?? ''}
                            onChange={(e) =>
                              updateField(method.payment_method, 'iban', e.target.value)
                            }
                            className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1.5 sm:col-span-2">
                          <label className="block text-xs font-medium text-[#292B26]">
                            Branch (optional)
                          </label>
                          <input
                            type="text"
                            value={method.branch_name ?? ''}
                            onChange={(e) =>
                              updateField(method.payment_method, 'branch_name', e.target.value)
                            }
                            className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                          />
                        </div>
                      </>
                    )}

                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="block text-xs font-medium text-[#292B26]">
                        Customer Payment Instructions
                      </label>
                      <textarea
                        rows={3}
                        value={method.payment_instructions ?? ''}
                        onChange={(e) =>
                          updateField(
                            method.payment_method,
                            'payment_instructions',
                            e.target.value
                          )
                        }
                        className="w-full px-3 py-2.5 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => void handleSaveMethod(method)}
                      className="inline-flex items-center gap-2 h-10 px-5 text-xs font-medium text-[#F7F4EC] bg-[#174B38] hover:bg-[#10382A] disabled:opacity-50 transition-colors"
                    >
                      {isSaving ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Save className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>Save {meta.title}</span>
                    </button>
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
