import { supabase, SUPABASE_UNCONFIGURED_MESSAGE } from './supabase';
import type { Deal, DiscountType, ServiceResult } from '../types/database';

export interface DealInput {
  title: string;
  description?: string | null;
  image_url?: string | null;
  discount_type: DiscountType;
  discount_value?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  is_active: boolean;
}

export function isDealWithinWindow(deal: Deal, nowMs = Date.now()): boolean {
  if (!deal.is_active) return false;
  if (deal.start_date) {
    const startMs = new Date(deal.start_date).getTime();
    if (Number.isFinite(startMs) && startMs > nowMs) return false;
  }
  if (deal.end_date) {
    const endMs = new Date(deal.end_date).getTime();
    if (Number.isFinite(endMs) && endMs < nowMs) return false;
  }
  return true;
}

export async function fetchActiveDeals(): Promise<ServiceResult<Deal[]>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { data, error } = await supabase
    .from('deals')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) {
    return { data: null, error: error.message };
  }

  const nowMs = Date.now();
  const activeDeals = ((data ?? []) as Deal[]).filter((deal) => isDealWithinWindow(deal, nowMs));
  return { data: activeDeals, error: null };
}

export async function fetchAllDeals(): Promise<ServiceResult<Deal[]>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { data, error } = await supabase
    .from('deals')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: (data ?? []) as Deal[], error: null };
}

export async function createDeal(input: DealInput): Promise<ServiceResult<Deal>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { data, error } = await supabase
    .from('deals')
    .insert({
      title: input.title.trim(),
      description: input.description?.trim() || null,
      image_url: input.image_url?.trim() || null,
      discount_type: input.discount_type,
      discount_value:
        input.discount_value !== undefined && input.discount_value !== null
          ? input.discount_value
          : null,
      start_date: input.start_date || null,
      end_date: input.end_date || null,
      is_active: input.is_active,
    })
    .select()
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as Deal, error: null };
}

export async function updateDeal(
  id: string,
  input: Partial<DealInput>
): Promise<ServiceResult<Deal>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const payload: Record<string, unknown> = {};
  if (input.title !== undefined) payload.title = input.title.trim();
  if (input.description !== undefined) payload.description = input.description?.trim() || null;
  if (input.image_url !== undefined) payload.image_url = input.image_url?.trim() || null;
  if (input.discount_type !== undefined) payload.discount_type = input.discount_type;
  if (input.discount_value !== undefined) payload.discount_value = input.discount_value;
  if (input.start_date !== undefined) payload.start_date = input.start_date || null;
  if (input.end_date !== undefined) payload.end_date = input.end_date || null;
  if (input.is_active !== undefined) payload.is_active = input.is_active;

  const { data, error } = await supabase
    .from('deals')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as Deal, error: null };
}

export async function deleteDeal(id: string): Promise<ServiceResult<boolean>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { error } = await supabase.from('deals').delete().eq('id', id);
  if (error) {
    return { data: null, error: error.message };
  }

  return { data: true, error: null };
}

export async function countActiveDeals(): Promise<ServiceResult<number>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { count, error } = await supabase
    .from('deals')
    .select('*', { count: 'exact', head: true })
    .eq('is_active', true);

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: count ?? 0, error: null };
}
