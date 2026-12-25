-- =============================================================================
-- LoyalLoop Migration 00004: Storage Bucket & Initial Super Admin Guide
-- =============================================================================

-- Create public bucket for business logos (max 2 MB, images only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'business-logos',
  'business-logos',
  TRUE,
  2097152,
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
)
ON CONFLICT (id) DO NOTHING;

-- Allow anyone to view logos (needed on customer digital loyalty cards & QR posters)
DROP POLICY IF EXISTS "public_read_business_logos" ON storage.objects;
CREATE POLICY "public_read_business_logos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'business-logos');

-- Allow authenticated business owners to upload/update logos under their own folder (user_id/...)
DROP POLICY IF EXISTS "owner_upload_business_logo" ON storage.objects;
CREATE POLICY "owner_upload_business_logo"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'business-logos'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

DROP POLICY IF EXISTS "owner_update_business_logo" ON storage.objects;
CREATE POLICY "owner_update_business_logo"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'business-logos'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  )
  WITH CHECK (
    bucket_id = 'business-logos'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

DROP POLICY IF EXISTS "owner_delete_business_logo" ON storage.objects;
CREATE POLICY "owner_delete_business_logo"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'business-logos'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- -----------------------------------------------------------------------------
-- HOW TO PROMOTE YOUR INITIAL SUPER ADMIN (RUN MANUALLY ONCE IN SQL EDITOR)
-- -----------------------------------------------------------------------------
-- 1. Sign up normally in the app (or create a user in Supabase Auth -> Users).
-- 2. Run this statement in Supabase Dashboard -> SQL Editor (service role context):
--
--    UPDATE public.profiles
--    SET role = 'super_admin'
--    WHERE email = 'admin@yourdomain.com';
--
-- Never grant super_admin via client signup metadata or public API endpoints.
