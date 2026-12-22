import { supabase, SUPABASE_UNCONFIGURED_MESSAGE } from './supabase';
import type { ServiceResult } from '../types/database';

export type StorageBucket = 'product-images' | 'event-images' | 'gallery-images' | 'site-assets';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return 'Please choose a JPG, JPEG, PNG, or WebP image file.';
  }
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED_EXTENSIONS.has(extension)) {
    return 'File extension must be .jpg, .jpeg, .png, or .webp.';
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'Image file size must be 5 MB or smaller.';
  }
  return null;
}

export async function uploadPublicAsset(
  bucket: StorageBucket,
  file: File,
  folder = 'general'
): Promise<ServiceResult<string>> {
  if (!supabase) {
    return { data: null, error: SUPABASE_UNCONFIGURED_MESSAGE, unconfigured: true };
  }

  const validationError = validateImageFile(file);
  if (validationError) {
    return { data: null, error: validationError };
  }

  const extension = file.name.split('.').pop()?.toLowerCase() || 'webp';
  const safeFolder = folder.toLowerCase().replace(/[^a-z0-9-_]/g, '') || 'general';
  const uniqueName = `${crypto.randomUUID()}.${extension}`;
  const path = `${safeFolder}/${uniqueName}`;

  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: file.type,
    upsert: false,
    cacheControl: '31536000',
  });

  if (error) {
    return { data: null, error: error.message };
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return { data: data.publicUrl, error: null };
}

/**
 * Safely deletes a previously uploaded asset if the URL belongs to the
 * specified Supabase Storage bucket. Never throws on external/static URLs.
 */
export async function deletePublicAssetByUrl(
  bucket: StorageBucket,
  publicUrl: string | null | undefined
): Promise<void> {
  if (!supabase || !publicUrl) return;

  try {
    const marker = `/storage/v1/object/public/${bucket}/`;
    const idx = publicUrl.indexOf(marker);
    if (idx === -1) return;

    const rawPath = decodeURIComponent(publicUrl.slice(idx + marker.length).split('?')[0] ?? '');
    if (!rawPath || rawPath.includes('..') || rawPath.startsWith('/')) return;

    await supabase.storage.from(bucket).remove([rawPath]);
  } catch {
    // Non-fatal cleanup error; DB mutation remains primary source of truth.
  }
}
