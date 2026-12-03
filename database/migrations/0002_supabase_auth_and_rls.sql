-- IQRAA Supabase Auth integration and row-level security.
-- Apply only after 0001_initial_schema.sql on a dedicated Supabase project.

BEGIN;

ALTER TABLE public.users ALTER COLUMN password_hash DROP NOT NULL;
ALTER TABLE public.users
  ADD CONSTRAINT users_auth_user_fk
  FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, display_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'full_name'))
  ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_iqraa ON auth.users;
CREATE TRIGGER on_auth_user_created_iqraa
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Backfill accounts created in Supabase Auth before this migration.
INSERT INTO public.users (id, email, display_name)
SELECT id, email, COALESCE(raw_user_meta_data->>'display_name', raw_user_meta_data->>'full_name')
FROM auth.users
WHERE email IS NOT NULL
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.is_iqraa_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid() AND role = 'ADMIN' AND disabled_at IS NULL
  );
$$;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.library_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users_read_own_profile" ON public.users;
CREATE POLICY "users_read_own_profile" ON public.users
FOR SELECT TO authenticated USING (id = auth.uid() OR public.is_iqraa_admin());

DROP POLICY IF EXISTS "categories_public_read" ON public.categories;
CREATE POLICY "categories_public_read" ON public.categories
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "published_books_public_read" ON public.books;
CREATE POLICY "published_books_public_read" ON public.books
FOR SELECT TO anon, authenticated USING (status = 'PUBLISHED' OR public.is_iqraa_admin());

DROP POLICY IF EXISTS "published_translations_public_read" ON public.book_translations;
CREATE POLICY "published_translations_public_read" ON public.book_translations
FOR SELECT TO anon, authenticated USING (
  EXISTS (SELECT 1 FROM public.books b WHERE b.id = book_id AND b.status = 'PUBLISHED')
  OR public.is_iqraa_admin()
);

DROP POLICY IF EXISTS "orders_owner_or_admin_read" ON public.orders;
CREATE POLICY "orders_owner_or_admin_read" ON public.orders
FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_iqraa_admin());

DROP POLICY IF EXISTS "order_items_owner_or_admin_read" ON public.order_items;
CREATE POLICY "order_items_owner_or_admin_read" ON public.order_items
FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_iqraa_admin()))
);

DROP POLICY IF EXISTS "payment_submissions_owner_or_admin_read" ON public.payment_submissions;
CREATE POLICY "payment_submissions_owner_or_admin_read" ON public.payment_submissions
FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_iqraa_admin()))
);

DROP POLICY IF EXISTS "entitlements_owner_or_admin_read" ON public.library_entitlements;
CREATE POLICY "entitlements_owner_or_admin_read" ON public.library_entitlements
FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_iqraa_admin());

DROP POLICY IF EXISTS "reading_progress_owner_all" ON public.reading_progress;
CREATE POLICY "reading_progress_owner_all" ON public.reading_progress
FOR ALL TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "audit_logs_admin_read" ON public.admin_audit_logs;
CREATE POLICY "audit_logs_admin_read" ON public.admin_audit_logs
FOR SELECT TO authenticated USING (public.is_iqraa_admin());

-- No direct client policies are granted for orders, payment approvals, entitlements,
-- book imports, or audit-log writes. Those operations must go through audited server routes.
-- Storage remains private. The service-role key is server-only and bypasses RLS.

COMMIT;
