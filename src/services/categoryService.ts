import { supabase, SUPABASE_UNCONFIGURED_MESSAGE } from './supabase';
import type { Category, ServiceResult } from '../types/database';

export interface CategoryInput {
  name: string;
  slug: string;
  description?: string | null;
  image_url?: string | null;
  display_order: number;
  is_active: boolean;
}

export async function fetchActiveCategories(): Promise<ServiceResult<Category[]>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: (data ?? []) as Category[], error: null };
}

export async function fetchAllCategories(): Promise<ServiceResult<Category[]>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('display_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: (data ?? []) as Category[], error: null };
}

export async function createCategory(input: CategoryInput): Promise<ServiceResult<Category>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { data, error } = await supabase
    .from('categories')
    .insert({
      name: input.name.trim(),
      slug: input.slug.trim(),
      description: input.description?.trim() || null,
      image_url: input.image_url?.trim() || null,
      display_order: Number.isFinite(input.display_order) ? input.display_order : 0,
      is_active: input.is_active,
    })
    .select()
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as Category, error: null };
}

export async function updateCategory(
  id: string,
  input: Partial<CategoryInput>
): Promise<ServiceResult<Category>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const payload: Record<string, unknown> = {};
  if (input.name !== undefined) payload.name = input.name.trim();
  if (input.slug !== undefined) payload.slug = input.slug.trim();
  if (input.description !== undefined) payload.description = input.description?.trim() || null;
  if (input.image_url !== undefined) payload.image_url = input.image_url?.trim() || null;
  if (input.display_order !== undefined) {
    payload.display_order = Number.isFinite(input.display_order) ? input.display_order : 0;
  }
  if (input.is_active !== undefined) payload.is_active = input.is_active;

  const { data, error } = await supabase
    .from('categories')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as Category, error: null };
}

export async function countProductsInCategory(categoryId: string): Promise<ServiceResult<number>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { count, error } = await supabase
    .from('products')
    .select('*', { count: 'exact', head: true })
    .eq('category_id', categoryId);

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: count ?? 0, error: null };
}

export async function deleteCategory(id: string): Promise<ServiceResult<boolean>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const assignedCheck = await countProductsInCategory(id);
  if (assignedCheck.error) {
    return { data: null, error: assignedCheck.error };
  }

  if ((assignedCheck.data ?? 0) > 0) {
    return {
      data: null,
      error: `Cannot delete this category because ${assignedCheck.data} product${
        assignedCheck.data === 1 ? ' is' : 's are'
      } currently assigned to it. Please reassign or remove those products first.`,
    };
  }

  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) {
    return { data: null, error: error.message };
  }

  return { data: true, error: null };
}

export async function countActiveCategories(): Promise<ServiceResult<number>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { count, error } = await supabase
    .from('categories')
    .select('*', { count: 'exact', head: true })
    .eq('is_active', true);

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: count ?? 0, error: null };
}
