-- Expand administration metrics to include reader activity.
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
    (SELECT count(DISTINCT rp.user_id) FROM public.reading_progress rp),
    (SELECT COALESCE(sum(rp.last_page), 0) FROM public.reading_progress rp);
END;
$$;
REVOKE ALL ON FUNCTION public.iqraa_admin_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.iqraa_admin_stats() TO authenticated;
