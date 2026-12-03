-- Existing purchases remain readable when a book is archived from the public catalogue.
BEGIN;

DROP POLICY IF EXISTS "Entitled customers read purchased archived books" ON public.books;
CREATE POLICY "Entitled customers read purchased archived books" ON public.books
FOR SELECT TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.users u
  JOIN public.library_entitlements e ON e.user_id = u.id
  WHERE u.auth_user_id = auth.uid()
    AND u.disabled_at IS NULL
    AND e.book_id = books.id
    AND e.suspended_at IS NULL
));

DROP POLICY IF EXISTS "Entitled customers read purchased archived translations" ON public.book_translations;
CREATE POLICY "Entitled customers read purchased archived translations" ON public.book_translations
FOR SELECT TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.users u
  JOIN public.library_entitlements e ON e.user_id = u.id
  WHERE u.auth_user_id = auth.uid()
    AND u.disabled_at IS NULL
    AND e.book_id = book_translations.book_id
    AND e.suspended_at IS NULL
));

COMMIT;
