import { supabase, SUPABASE_UNCONFIGURED_MESSAGE } from './supabase';
import type { Product, ServiceResult } from '../types/database';

export interface ProductQueryOptions {
  categoryId?: string;
  featuredOnly?: boolean;
  limit?: number;
}

export function isProductPurchasable(product: Product): boolean {
  return product.is_active && product.is_available && product.stock_status !== 'out_of_stock';
}

export function hasValidCompareAtPrice(product: Product): boolean {
  return (
    product.compare_at_price !== null &&
    Number.isFinite(Number(product.compare_at_price)) &&
    Number(product.compare_at_price) > Number(product.price)
  );
}

export async function fetchActiveProducts(
  options: ProductQueryOptions = {}
): Promise<ServiceResult<Product[]>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  let query = supabase
    .from('products')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (options.categoryId) {
    query = query.eq('category_id', options.categoryId);
  }
  if (options.featuredOnly) {
    query = query.eq('is_featured', true);
  }
  if (options.limit) {
    query = query.limit(options.limit);
  }

  const { data, error } = await query;

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: (data ?? []) as Product[], error: null };
}

export async function fetchFeaturedProducts(limit = 8): Promise<ServiceResult<Product[]>> {
  return fetchActiveProducts({ featuredOnly: true, limit });
}

export async function fetchProductBySlug(slug: string): Promise<ServiceResult<Product | null>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: (data as Product | null) ?? null, error: null };
}

export async function fetchRelatedProducts(
  categoryId: string | null,
  excludeProductId: string,
  limit = 4
): Promise<ServiceResult<Product[]>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  let query = supabase
    .from('products')
    .select('*')
    .eq('is_active', true)
    .neq('id', excludeProductId)
    .order('is_featured', { ascending: false })
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false })
    .limit(limit);

  if (categoryId) {
    query = query.eq('category_id', categoryId);
  }

  const { data, error } = await query;

  if (error) {
    return { data: null, error: error.message };
  }

  const rows = (data ?? []) as Product[];

  // If the category has fewer than requested related items, fill from other active products.
  if (categoryId && rows.length < limit) {
    const excludeSet = new Set([excludeProductId, ...rows.map((item) => item.id)]);
    const fallbackRes = await supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('is_featured', { ascending: false })
      .order('display_order', { ascending: true })
      .limit(limit + excludeSet.size);

    if (!fallbackRes.error && fallbackRes.data) {
      const extras = (fallbackRes.data as Product[])
        .filter((item) => !excludeSet.has(item.id))
        .slice(0, limit - rows.length);
      return { data: [...rows, ...extras], error: null };
    }
  }

  return { data: rows, error: null };
}

export async function fetchActiveProductsByIds(
  ids: string[]
): Promise<ServiceResult<Product[]>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const uniqueIds = Array.from(new Set(ids.filter((id) => id.trim().length > 0)));
  if (uniqueIds.length === 0) {
    return { data: [], error: null };
  }

  const { data, error } = await supabase
    .from('products')
    .select('*')
    .in('id', uniqueIds);

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: (data ?? []) as Product[], error: null };
}

export interface ProductInput {
  category_id: string | null;
  name: string;
  slug: string;
  short_description?: string | null;
  description?: string | null;
  price: number;
  compare_at_price?: number | null;
  images: string[];
  is_featured: boolean;
  is_available: boolean;
  is_active: boolean;
  stock_status: Product['stock_status'];
  display_order: number;
}

export async function fetchAllProducts(): Promise<ServiceResult<Product[]>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: (data ?? []) as Product[], error: null };
}

export async function createProduct(input: ProductInput): Promise<ServiceResult<Product>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { data, error } = await supabase
    .from('products')
    .insert({
      category_id: input.category_id || null,
      name: input.name.trim(),
      slug: input.slug.trim(),
      short_description: input.short_description?.trim() || null,
      description: input.description?.trim() || null,
      price: input.price,
      compare_at_price:
        input.compare_at_price !== undefined && input.compare_at_price !== null
          ? input.compare_at_price
          : null,
      images: input.images,
      is_featured: input.is_featured,
      is_available: input.is_available,
      is_active: input.is_active,
      stock_status: input.stock_status,
      display_order: Number.isFinite(input.display_order) ? input.display_order : 0,
    })
    .select()
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as Product, error: null };
}

export async function updateProduct(
  id: string,
  input: Partial<ProductInput>
): Promise<ServiceResult<Product>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const payload: Record<string, unknown> = {};
  if (input.category_id !== undefined) payload.category_id = input.category_id || null;
  if (input.name !== undefined) payload.name = input.name.trim();
  if (input.slug !== undefined) payload.slug = input.slug.trim();
  if (input.short_description !== undefined) {
    payload.short_description = input.short_description?.trim() || null;
  }
  if (input.description !== undefined) payload.description = input.description?.trim() || null;
  if (input.price !== undefined) payload.price = input.price;
  if (input.compare_at_price !== undefined) payload.compare_at_price = input.compare_at_price;
  if (input.images !== undefined) payload.images = input.images;
  if (input.is_featured !== undefined) payload.is_featured = input.is_featured;
  if (input.is_available !== undefined) payload.is_available = input.is_available;
  if (input.is_active !== undefined) payload.is_active = input.is_active;
  if (input.stock_status !== undefined) payload.stock_status = input.stock_status;
  if (input.display_order !== undefined) {
    payload.display_order = Number.isFinite(input.display_order) ? input.display_order : 0;
  }

  const { data, error } = await supabase
    .from('products')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as Product, error: null };
}

export async function deleteProduct(id: string): Promise<ServiceResult<boolean>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) {
    return { data: null, error: error.message };
  }

  return { data: true, error: null };
}

export async function countAllProducts(): Promise<ServiceResult<number>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { count, error } = await supabase
    .from('products')
    .select('*', { count: 'exact', head: true });

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: count ?? 0, error: null };
}
