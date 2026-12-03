-- Public thumbnails only; original PDFs and reading pages remain private.
BEGIN;
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('book-covers', 'book-covers', true, 5242880, ARRAY['image/webp','image/jpeg','image/png'])
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public read book covers" ON storage.objects;
CREATE POLICY "Public read book covers" ON storage.objects
FOR SELECT TO anon, authenticated USING (bucket_id = 'book-covers');

DROP POLICY IF EXISTS "Admins upload book covers" ON storage.objects;
CREATE POLICY "Admins upload book covers" ON storage.objects
FOR INSERT TO authenticated WITH CHECK (bucket_id = 'book-covers' AND public.iqraa_is_admin());

DROP POLICY IF EXISTS "Admins update book covers" ON storage.objects;
CREATE POLICY "Admins update book covers" ON storage.objects
FOR UPDATE TO authenticated USING (bucket_id = 'book-covers' AND public.iqraa_is_admin())
WITH CHECK (bucket_id = 'book-covers' AND public.iqraa_is_admin());
COMMIT;
