-- Private page assets for the entitled-only IQRAA Flipbook reader.
-- Run after 0001_initial_schema.sql in a Supabase PostgreSQL project.

BEGIN;

ALTER TABLE public.users
  ALTER COLUMN password_hash DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.book_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  page_number INTEGER NOT NULL CHECK (page_number > 0),
  object_key TEXT NOT NULL UNIQUE,
  width INTEGER,
  height INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(book_id, page_number)
);
CREATE INDEX IF NOT EXISTS book_pages_book_order_idx ON public.book_pages(book_id, page_number);

CREATE OR REPLACE FUNCTION public.iqraa_sync_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (email, password_hash, display_name, auth_user_id)
  VALUES (NEW.email, NULL, COALESCE(NEW.raw_user_meta_data->>'display_name', ''), NEW.id)
  ON CONFLICT (lower(email)) DO UPDATE
    SET auth_user_id = EXCLUDED.auth_user_id,
        updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS iqraa_auth_user_created ON auth.users;
CREATE TRIGGER iqraa_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.iqraa_sync_auth_user();

-- Keep the book source PDF and rendered page images in private buckets.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('book-sources', 'book-sources', false, 52428800, ARRAY['application/pdf']),
  ('book-pages', 'book-pages', false, 10485760, ARRAY['image/webp','image/jpeg','image/png'])
ON CONFLICT (id) DO UPDATE SET public = false;

ALTER TABLE public.book_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.library_entitlements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage book pages" ON public.book_pages;
CREATE POLICY "Admins manage book pages" ON public.book_pages
FOR ALL TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.users u
  WHERE u.auth_user_id = auth.uid() AND u.role = 'ADMIN' AND u.disabled_at IS NULL
))
WITH CHECK (EXISTS (
  SELECT 1 FROM public.users u
  WHERE u.auth_user_id = auth.uid() AND u.role = 'ADMIN' AND u.disabled_at IS NULL
));

DROP POLICY IF EXISTS "Readers view entitled book pages" ON public.book_pages;
CREATE POLICY "Readers view entitled book pages" ON public.book_pages
FOR SELECT TO authenticated
USING (EXISTS (
  SELECT 1
  FROM public.users u
  JOIN public.library_entitlements e ON e.user_id = u.id
  WHERE u.auth_user_id = auth.uid()
    AND u.disabled_at IS NULL
    AND e.book_id = book_pages.book_id
    AND e.suspended_at IS NULL
));

DROP POLICY IF EXISTS "Users view own entitlements" ON public.library_entitlements;
CREATE POLICY "Users view own entitlements" ON public.library_entitlements
FOR SELECT TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.users u
  WHERE u.id = library_entitlements.user_id
    AND u.auth_user_id = auth.uid()
    AND u.disabled_at IS NULL
));

DROP POLICY IF EXISTS "Entitled readers access private page images" ON storage.objects;
CREATE POLICY "Entitled readers access private page images" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'book-pages'
  AND EXISTS (
    SELECT 1
    FROM public.book_pages p
    JOIN public.users u ON u.auth_user_id = auth.uid()
    JOIN public.library_entitlements e ON e.user_id = u.id AND e.book_id = p.book_id
    WHERE p.object_key = storage.objects.name
      AND u.disabled_at IS NULL
      AND e.suspended_at IS NULL
  )
);

DROP POLICY IF EXISTS "Admins upload private book files" ON storage.objects;
CREATE POLICY "Admins upload private book files" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id IN ('book-sources', 'book-pages')
  AND EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.auth_user_id = auth.uid() AND u.role = 'ADMIN' AND u.disabled_at IS NULL
  )
);

DROP POLICY IF EXISTS "Admins update private book files" ON storage.objects;
CREATE POLICY "Admins update private book files" ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id IN ('book-sources', 'book-pages')
  AND EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.auth_user_id = auth.uid() AND u.role = 'ADMIN' AND u.disabled_at IS NULL
  )
);

COMMIT;
