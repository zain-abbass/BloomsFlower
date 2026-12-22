-- ==============================================================================
-- BLOOMS FLOWER — Supabase Storage Buckets & Policies
-- Execution Order: Run AFTER `supabase/schema.sql` in Supabase SQL Editor.
-- Enforces:
--   - 4 dedicated buckets with 5 MB limit and JPG/JPEG/PNG/WebP MIME restriction
--   - Public read access for published storefront assets
--   - Strictly authorized admin-only INSERT / UPDATE / DELETE via public.is_admin()
-- ==============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-images', 'product-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('event-images',   'event-images',   true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('gallery-images', 'gallery-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('site-assets',    'site-assets',    true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET
  public             = EXCLUDED.public,
  file_size_limit    = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Clear prior policy names so this script can be safely re-run
DROP POLICY IF EXISTS "blooms_public_read_assets" ON storage.objects;
DROP POLICY IF EXISTS "blooms_admin_insert_assets" ON storage.objects;
DROP POLICY IF EXISTS "blooms_admin_update_assets" ON storage.objects;
DROP POLICY IF EXISTS "blooms_admin_delete_assets" ON storage.objects;

-- 1. Public Read Access (Storefront images only in the 4 designated buckets)
CREATE POLICY "blooms_public_read_assets"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (
    bucket_id IN ('product-images', 'event-images', 'gallery-images', 'site-assets')
  );

-- 2. Admin-only Upload (checks bucket, admin authorization, and allowed extension)
CREATE POLICY "blooms_admin_insert_assets"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id IN ('product-images', 'event-images', 'gallery-images', 'site-assets')
    AND public.is_admin()
    AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp')
  );

-- 3. Admin-only Update
CREATE POLICY "blooms_admin_update_assets"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id IN ('product-images', 'event-images', 'gallery-images', 'site-assets')
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id IN ('product-images', 'event-images', 'gallery-images', 'site-assets')
    AND public.is_admin()
    AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp')
  );

-- 4. Admin-only Delete
CREATE POLICY "blooms_admin_delete_assets"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id IN ('product-images', 'event-images', 'gallery-images', 'site-assets')
    AND public.is_admin()
  );
