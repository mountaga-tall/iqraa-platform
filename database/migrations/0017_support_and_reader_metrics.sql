-- Make reader activity counts reflect active accounts and active entitlements.
DROP FUNCTION IF EXISTS public.iqraa_admin_stats();
CREATE FUNCTION public.iqraa_admin_stats()
RETURNS TABLE (
  customer_count BIGINT,
  published_book_count BIGINT,
  order_count BIGINT,
  pending_payment_count BIGINT,
  approved_revenue_xof BIGINT,
  active_reader_count BIGINT,
  saved_reading_pages BIGINT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.iqraa_is_admin() THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  RETURN QUERY
  SELECT
    (SELECT count(*) FROM public.users u WHERE u.role = 'CUSTOMER' AND u.disabled_at IS NULL),
    (SELECT count(*) FROM public.books b WHERE b.status = 'PUBLISHED'),
    (SELECT count(*) FROM public.orders o),
    (SELECT count(*) FROM public.payment_submissions p WHERE p.status = 'SUBMITTED'),
    (SELECT COALESCE(sum(o.total_amount), 0) FROM public.orders o WHERE o.status = 'PAID'),
    (SELECT count(DISTINCT rp.user_id) FROM public.reading_progress rp
      JOIN public.users u ON u.id = rp.user_id AND u.disabled_at IS NULL
      JOIN public.library_entitlements e ON e.user_id = rp.user_id AND e.book_id = rp.book_id AND e.suspended_at IS NULL),
    (SELECT COALESCE(sum(rp.last_page), 0) FROM public.reading_progress rp
      JOIN public.users u ON u.id = rp.user_id AND u.disabled_at IS NULL
      JOIN public.library_entitlements e ON e.user_id = rp.user_id AND e.book_id = rp.book_id AND e.suspended_at IS NULL);
END;
$$;
REVOKE ALL ON FUNCTION public.iqraa_admin_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.iqraa_admin_stats() TO authenticated;

CREATE OR REPLACE FUNCTION public.iqraa_public_support_email()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT support_email FROM public.payment_settings WHERE id = TRUE LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.iqraa_public_support_email() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.iqraa_public_support_email() TO anon, authenticated;
