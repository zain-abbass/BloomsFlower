import { supabase, SUPABASE_UNCONFIGURED_MESSAGE } from './supabase';
import type {
  DashboardSummary,
  Deal,
  Product,
  ServiceResult,
  SettingGroup,
  SiteSetting,
} from '../types/database';

export async function fetchPublicSettings(
  group?: SettingGroup
): Promise<ServiceResult<SiteSetting[]>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  let query = supabase
    .from('site_settings')
    .select('*')
    .eq('is_public', true)
    .order('setting_key', { ascending: true });

  if (group) {
    query = query.eq('setting_group', group);
  }

  const { data, error } = await query;

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: (data ?? []) as SiteSetting[], error: null };
}

export async function fetchPublicSettingsMap(): Promise<
  ServiceResult<Record<string, Record<string, unknown>>>
> {
  const res = await fetchPublicSettings();
  if (res.error || !res.data) {
    return { data: null, error: res.error, unconfigured: res.unconfigured };
  }

  const map: Record<string, Record<string, unknown>> = {};
  for (const row of res.data) {
    map[row.setting_key] = row.value ?? {};
  }
  return { data: map, error: null };
}

export async function upsertSiteSetting(
  settingKey: string,
  settingGroup: SettingGroup,
  value: Record<string, unknown>,
  isPublic = true
): Promise<ServiceResult<SiteSetting>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { data, error } = await supabase
    .from('site_settings')
    .upsert(
      {
        setting_key: settingKey,
        setting_group: settingGroup,
        value,
        is_public: isPublic,
      },
      { onConflict: 'setting_key' }
    )
    .select()
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as SiteSetting, error: null };
}

export interface ExtendedDashboardData {
  summary: DashboardSummary & {
    activeProducts: number;
    totalCategories: number;
    totalEventProjects: number;
    totalGalleryImages: number;
  };
  recentProducts: Product[];
  updatedProducts: Product[];
  recentDeals: Deal[];
}

export async function fetchDashboardOverview(): Promise<ServiceResult<ExtendedDashboardData>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const [
    totalProducts,
    activeProducts,
    totalCategories,
    activeCategories,
    totalEvents,
    publishedEvents,
    activeDeals,
    totalGallery,
    publishedGallery,
    settings,
    payments,
    recentProductsRes,
    updatedProductsRes,
    recentDealsRes,
  ] = await Promise.all([
    supabase.from('products').select('*', { count: 'exact', head: true }),
    supabase.from('products').select('*', { count: 'exact', head: true }).eq('is_active', true),
    supabase.from('categories').select('*', { count: 'exact', head: true }),
    supabase.from('categories').select('*', { count: 'exact', head: true }).eq('is_active', true),
    supabase.from('event_projects').select('*', { count: 'exact', head: true }),
    supabase
      .from('event_projects')
      .select('*', { count: 'exact', head: true })
      .eq('is_published', true),
    supabase.from('deals').select('*', { count: 'exact', head: true }).eq('is_active', true),
    supabase.from('gallery_images').select('*', { count: 'exact', head: true }),
    supabase
      .from('gallery_images')
      .select('*', { count: 'exact', head: true })
      .eq('is_published', true),
    supabase.from('site_settings').select('*', { count: 'exact', head: true }),
    supabase
      .from('payment_settings')
      .select('*', { count: 'exact', head: true })
      .eq('is_enabled', true),
    supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('products')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(5),
    supabase
      .from('deals')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5),
  ]);

  const firstError =
    totalProducts.error ||
    activeProducts.error ||
    totalCategories.error ||
    activeCategories.error ||
    totalEvents.error ||
    publishedEvents.error ||
    activeDeals.error ||
    totalGallery.error ||
    publishedGallery.error ||
    settings.error ||
    payments.error ||
    recentProductsRes.error ||
    updatedProductsRes.error ||
    recentDealsRes.error;

  if (firstError) {
    return { data: null, error: firstError.message };
  }

  return {
    data: {
      summary: {
        totalProducts: totalProducts.count ?? 0,
        activeProducts: activeProducts.count ?? 0,
        totalCategories: totalCategories.count ?? 0,
        activeCategories: activeCategories.count ?? 0,
        totalEventProjects: totalEvents.count ?? 0,
        publishedEvents: publishedEvents.count ?? 0,
        activeDeals: activeDeals.count ?? 0,
        totalGalleryImages: totalGallery.count ?? 0,
        galleryImagesCount: publishedGallery.count ?? 0,
        configuredSettingsCount: settings.count ?? 0,
        enabledPaymentsCount: payments.count ?? 0,
      },
      recentProducts: (recentProductsRes.data ?? []) as Product[],
      updatedProducts: (updatedProductsRes.data ?? []) as Product[],
      recentDeals: (recentDealsRes.data ?? []) as Deal[],
    },
    error: null,
  };
}

export async function fetchDashboardSummary(): Promise<ServiceResult<DashboardSummary>> {
  const overview = await fetchDashboardOverview();
  if (overview.error || !overview.data) {
    return { data: null, error: overview.error, unconfigured: overview.unconfigured };
  }
  return { data: overview.data.summary, error: null };
}
