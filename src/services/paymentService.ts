import { supabase, SUPABASE_UNCONFIGURED_MESSAGE } from './supabase';
import type {
  PaymentMethodKey,
  PaymentSetting,
  PublicPaymentMethod,
  ServiceResult,
} from '../types/database';

export interface PaymentSettingUpdateInput {
  payment_method: PaymentMethodKey;
  is_enabled: boolean;
  display_name: string;
  payment_instructions: string | null;
  account_holder_name: string | null;
  mobile_number: string | null;
  account_number: string | null;
  bank_name: string | null;
  account_title: string | null;
  iban: string | null;
  branch_name: string | null;
  receipt_whatsapp_number: string | null;
  display_order: number;
}

/**
 * Fetches ONLY enabled payment methods & instruction fields via the
 * hardened Postgres RPC `get_public_payment_methods()`.
 * Disabled or private account details are never exposed publicly.
 */
export async function fetchPublicPaymentMethods(): Promise<ServiceResult<PublicPaymentMethod[]>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { data, error } = await supabase.rpc('get_public_payment_methods');

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: (data ?? []) as PublicPaymentMethod[], error: null };
}

/**
 * Admin-only read of all payment method configurations.
 * Enforced at the database level via RLS (`public.is_admin()`).
 */
export async function fetchAdminPaymentSettings(): Promise<ServiceResult<PaymentSetting[]>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { data, error } = await supabase
    .from('payment_settings')
    .select('*')
    .order('display_order', { ascending: true });

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: (data ?? []) as PaymentSetting[], error: null };
}

/**
 * Admin-only save/upsert for a single payment method configuration.
 * Protected at the database level by RLS policy `payment_settings_admin_all`.
 */
export async function saveAdminPaymentSetting(
  input: PaymentSettingUpdateInput
): Promise<ServiceResult<PaymentSetting>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { data, error } = await supabase
    .from('payment_settings')
    .upsert(
      {
        payment_method: input.payment_method,
        is_enabled: input.is_enabled,
        display_name: input.display_name.trim(),
        payment_instructions: input.payment_instructions?.trim() || null,
        account_holder_name: input.account_holder_name?.trim() || null,
        mobile_number: input.mobile_number?.trim() || null,
        account_number: input.account_number?.trim() || null,
        bank_name: input.bank_name?.trim() || null,
        account_title: input.account_title?.trim() || null,
        iban: input.iban?.trim() || null,
        branch_name: input.branch_name?.trim() || null,
        receipt_whatsapp_number: input.receipt_whatsapp_number?.trim() || '923061065700',
        display_order: input.display_order,
      },
      { onConflict: 'payment_method' }
    )
    .select()
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as PaymentSetting, error: null };
}

/**
 * Updates the shared WhatsApp receipt number across all configured payment methods.
 */
export async function updateReceiptWhatsAppForAllMethods(
  whatsappNumber: string
): Promise<ServiceResult<boolean>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const cleaned = whatsappNumber.trim();
  if (!cleaned) {
    return { data: null, error: 'Please provide a valid WhatsApp receipt number.' };
  }

  const { error } = await supabase
    .from('payment_settings')
    .update({ receipt_whatsapp_number: cleaned })
    .in('payment_method', ['cod', 'jazzcash', 'easypaisa', 'bank_transfer']);

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: true, error: null };
}
