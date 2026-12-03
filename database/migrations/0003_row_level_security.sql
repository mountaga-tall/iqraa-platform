-- IQRAA row-level security for catalogue, customer data and reading progress.
BEGIN;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own profile" ON public.users;
CREATE POLICY "Users read own profile" ON public.users FOR SELECT TO authenticated
USING (auth_user_id = auth.uid());
DROP POLICY IF EXISTS "Admins manage profiles" ON public.users;
CREATE POLICY "Admins manage profiles" ON public.users FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.users a WHERE a.auth_user_id = auth.uid() AND a.role = 'ADMIN' AND a.disabled_at IS NULL))
WITH CHECK (EXISTS (SELECT 1 FROM public.users a WHERE a.auth_user_id = auth.uid() AND a.role = 'ADMIN' AND a.disabled_at IS NULL));

DROP POLICY IF EXISTS "Public reads categories" ON public.categories;
CREATE POLICY "Public reads categories" ON public.categories FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Public reads published books" ON public.books;
CREATE POLICY "Public reads published books" ON public.books FOR SELECT TO anon, authenticated USING (status = 'PUBLISHED');
DROP POLICY IF EXISTS "Admins manage books" ON public.books;
CREATE POLICY "Admins manage books" ON public.books FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.users a WHERE a.auth_user_id = auth.uid() AND a.role = 'ADMIN' AND a.disabled_at IS NULL))
WITH CHECK (EXISTS (SELECT 1 FROM public.users a WHERE a.auth_user_id = auth.uid() AND a.role = 'ADMIN' AND a.disabled_at IS NULL));
DROP POLICY IF EXISTS "Public reads translations for published books" ON public.book_translations;
CREATE POLICY "Public reads translations for published books" ON public.book_translations FOR SELECT TO anon, authenticated
USING (EXISTS (SELECT 1 FROM public.books b WHERE b.id = book_id AND b.status = 'PUBLISHED'));
DROP POLICY IF EXISTS "Admins manage translations" ON public.book_translations;
CREATE POLICY "Admins manage translations" ON public.book_translations FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.users a WHERE a.auth_user_id = auth.uid() AND a.role = 'ADMIN' AND a.disabled_at IS NULL))
WITH CHECK (EXISTS (SELECT 1 FROM public.users a WHERE a.auth_user_id = auth.uid() AND a.role = 'ADMIN' AND a.disabled_at IS NULL));

DROP POLICY IF EXISTS "Customers read own orders" ON public.orders;
CREATE POLICY "Customers read own orders" ON public.orders FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.users u WHERE u.id = user_id AND u.auth_user_id = auth.uid()));
DROP POLICY IF EXISTS "Admins manage orders" ON public.orders;
CREATE POLICY "Admins manage orders" ON public.orders FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.users a WHERE a.auth_user_id = auth.uid() AND a.role = 'ADMIN' AND a.disabled_at IS NULL))
WITH CHECK (EXISTS (SELECT 1 FROM public.users a WHERE a.auth_user_id = auth.uid() AND a.role = 'ADMIN' AND a.disabled_at IS NULL));

DROP POLICY IF EXISTS "Customers read own order items" ON public.order_items;
CREATE POLICY "Customers read own order items" ON public.order_items FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.orders o JOIN public.users u ON u.id = o.user_id WHERE o.id = order_id AND u.auth_user_id = auth.uid()));
DROP POLICY IF EXISTS "Admins manage order items" ON public.order_items;
CREATE POLICY "Admins manage order items" ON public.order_items FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.users a WHERE a.auth_user_id = auth.uid() AND a.role = 'ADMIN' AND a.disabled_at IS NULL))
WITH CHECK (EXISTS (SELECT 1 FROM public.users a WHERE a.auth_user_id = auth.uid() AND a.role = 'ADMIN' AND a.disabled_at IS NULL));

DROP POLICY IF EXISTS "Customers read own payment submissions" ON public.payment_submissions;
CREATE POLICY "Customers read own payment submissions" ON public.payment_submissions FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.orders o JOIN public.users u ON u.id = o.user_id WHERE o.id = order_id AND u.auth_user_id = auth.uid()));
DROP POLICY IF EXISTS "Customers submit own payment references" ON public.payment_submissions;
CREATE POLICY "Customers submit own payment references" ON public.payment_submissions FOR INSERT TO authenticated
WITH CHECK (status = 'SUBMITTED' AND reviewed_by IS NULL AND reviewed_at IS NULL AND EXISTS (
  SELECT 1 FROM public.orders o JOIN public.users u ON u.id = o.user_id
  WHERE o.id = order_id AND u.auth_user_id = auth.uid() AND o.status IN ('PENDING_PAYMENT','UNDER_REVIEW')
));
DROP POLICY IF EXISTS "Admins review payment submissions" ON public.payment_submissions;
CREATE POLICY "Admins review payment submissions" ON public.payment_submissions FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.users a WHERE a.auth_user_id = auth.uid() AND a.role = 'ADMIN' AND a.disabled_at IS NULL))
WITH CHECK (EXISTS (SELECT 1 FROM public.users a WHERE a.auth_user_id = auth.uid() AND a.role = 'ADMIN' AND a.disabled_at IS NULL));

DROP POLICY IF EXISTS "Customers update own reading progress" ON public.reading_progress;
CREATE POLICY "Customers update own reading progress" ON public.reading_progress FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.users u JOIN public.library_entitlements e ON e.user_id = u.id WHERE u.auth_user_id = auth.uid() AND u.disabled_at IS NULL AND e.book_id = reading_progress.book_id AND e.suspended_at IS NULL))
WITH CHECK (EXISTS (SELECT 1 FROM public.users u JOIN public.library_entitlements e ON e.user_id = u.id WHERE u.auth_user_id = auth.uid() AND u.disabled_at IS NULL AND e.book_id = reading_progress.book_id AND e.suspended_at IS NULL));
DROP POLICY IF EXISTS "Admins read audit log" ON public.admin_audit_logs;
CREATE POLICY "Admins read audit log" ON public.admin_audit_logs FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.users a WHERE a.auth_user_id = auth.uid() AND a.role = 'ADMIN' AND a.disabled_at IS NULL));

COMMIT;
