import { supabase, SUPABASE_UNCONFIGURED_MESSAGE } from './supabase';
import type { EventProject, GalleryImage, ServiceResult } from '../types/database';

export interface EventProjectInput {
  title: string;
  slug: string;
  category: string;
  description?: string | null;
  location?: string | null;
  cover_image?: string | null;
  gallery_images: string[];
  is_featured: boolean;
  is_published: boolean;
  display_order: number;
}

export interface GalleryImageInput {
  image_url: string;
  title?: string | null;
  description?: string | null;
  category?: string | null;
  display_order: number;
  is_published: boolean;
}

export async function fetchPublishedEvents(): Promise<ServiceResult<EventProject[]>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { data, error } = await supabase
    .from('event_projects')
    .select('*')
    .eq('is_published', true)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: (data ?? []) as EventProject[], error: null };
}

export async function fetchAllEvents(): Promise<ServiceResult<EventProject[]>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { data, error } = await supabase
    .from('event_projects')
    .select('*')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: (data ?? []) as EventProject[], error: null };
}

export async function createEventProject(
  input: EventProjectInput
): Promise<ServiceResult<EventProject>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { data, error } = await supabase
    .from('event_projects')
    .insert({
      title: input.title.trim(),
      slug: input.slug.trim(),
      category: input.category.trim(),
      description: input.description?.trim() || null,
      location: input.location?.trim() || null,
      cover_image: input.cover_image?.trim() || null,
      gallery_images: input.gallery_images,
      is_featured: input.is_featured,
      is_published: input.is_published,
      display_order: Number.isFinite(input.display_order) ? input.display_order : 0,
    })
    .select()
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as EventProject, error: null };
}

export async function updateEventProject(
  id: string,
  input: Partial<EventProjectInput>
): Promise<ServiceResult<EventProject>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const payload: Record<string, unknown> = {};
  if (input.title !== undefined) payload.title = input.title.trim();
  if (input.slug !== undefined) payload.slug = input.slug.trim();
  if (input.category !== undefined) payload.category = input.category.trim();
  if (input.description !== undefined) payload.description = input.description?.trim() || null;
  if (input.location !== undefined) payload.location = input.location?.trim() || null;
  if (input.cover_image !== undefined) payload.cover_image = input.cover_image?.trim() || null;
  if (input.gallery_images !== undefined) payload.gallery_images = input.gallery_images;
  if (input.is_featured !== undefined) payload.is_featured = input.is_featured;
  if (input.is_published !== undefined) payload.is_published = input.is_published;
  if (input.display_order !== undefined) {
    payload.display_order = Number.isFinite(input.display_order) ? input.display_order : 0;
  }

  const { data, error } = await supabase
    .from('event_projects')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as EventProject, error: null };
}

export async function deleteEventProject(id: string): Promise<ServiceResult<boolean>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { error } = await supabase.from('event_projects').delete().eq('id', id);
  if (error) {
    return { data: null, error: error.message };
  }

  return { data: true, error: null };
}

export async function fetchPublishedGallery(): Promise<ServiceResult<GalleryImage[]>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { data, error } = await supabase
    .from('gallery_images')
    .select('*')
    .eq('is_published', true)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: (data ?? []) as GalleryImage[], error: null };
}

export async function fetchAllGalleryImages(): Promise<ServiceResult<GalleryImage[]>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { data, error } = await supabase
    .from('gallery_images')
    .select('*')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: (data ?? []) as GalleryImage[], error: null };
}

export async function createGalleryImage(
  input: GalleryImageInput
): Promise<ServiceResult<GalleryImage>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { data, error } = await supabase
    .from('gallery_images')
    .insert({
      image_url: input.image_url.trim(),
      title: input.title?.trim() || null,
      description: input.description?.trim() || null,
      category: input.category?.trim() || null,
      display_order: Number.isFinite(input.display_order) ? input.display_order : 0,
      is_published: input.is_published,
    })
    .select()
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as GalleryImage, error: null };
}

export async function updateGalleryImage(
  id: string,
  input: Partial<GalleryImageInput>
): Promise<ServiceResult<GalleryImage>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const payload: Record<string, unknown> = {};
  if (input.image_url !== undefined) payload.image_url = input.image_url.trim();
  if (input.title !== undefined) payload.title = input.title?.trim() || null;
  if (input.description !== undefined) payload.description = input.description?.trim() || null;
  if (input.category !== undefined) payload.category = input.category?.trim() || null;
  if (input.display_order !== undefined) {
    payload.display_order = Number.isFinite(input.display_order) ? input.display_order : 0;
  }
  if (input.is_published !== undefined) payload.is_published = input.is_published;

  const { data, error } = await supabase
    .from('gallery_images')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as GalleryImage, error: null };
}

export async function deleteGalleryImage(id: string): Promise<ServiceResult<boolean>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { error } = await supabase.from('gallery_images').delete().eq('id', id);
  if (error) {
    return { data: null, error: error.message };
  }

  return { data: true, error: null };
}

export async function countPublishedEvents(): Promise<ServiceResult<number>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { count, error } = await supabase
    .from('event_projects')
    .select('*', { count: 'exact', head: true })
    .eq('is_published', true);

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: count ?? 0, error: null };
}

export async function countPublishedGalleryImages(): Promise<ServiceResult<number>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const { count, error } = await supabase
    .from('gallery_images')
    .select('*', { count: 'exact', head: true })
    .eq('is_published', true);

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: count ?? 0, error: null };
}
