-- Administrative visibility and reversible control over library entitlements.
BEGIN;

CREATE OR REPLACE FUNCTION public.iqraa_admin_list_entitlements()
RETURNS TABLE (
  entitlement_id UUID,
  customer_email VARCHAR,
  customer_name VARCHAR,
  book_title VARCHAR,
  granted_at TIMESTAMPTZ,
  suspended_at TIMESTAMPTZ,
  suspension_reason TEXT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.iqraa_is_admin() THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  RETURN QUERY
  SELECT e.id, u.email, COALESCE(u.display_name, ''), COALESCE(t.title, b.slug),
         e.granted_at, e.suspended_at, e.suspension_reason
  FROM public.library_entitlements e
  JOIN public.users u ON u.id = e.user_id
  JOIN public.books b ON b.id = e.book_id
  LEFT JOIN LATERAL (
    SELECT bt.title FROM public.book_translations bt
    WHERE bt.book_id = b.id ORDER BY CASE bt.locale WHEN 'fr' THEN 0 WHEN 'en' THEN 1 ELSE 2 END LIMIT 1
  ) t ON TRUE
  ORDER BY e.granted_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.iqraa_set_entitlement_status(
  p_entitlement_id UUID,
  p_suspend BOOLEAN,
  p_reason TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID;
  v_user_id UUID;
  v_book_id UUID;
BEGIN
  SELECT id INTO v_admin_id FROM public.users
  WHERE auth_user_id = auth.uid() AND role = 'ADMIN' AND disabled_at IS NULL;
  IF v_admin_id IS NULL THEN RAISE EXCEPTION 'Administrator access required'; END IF;

  UPDATE public.library_entitlements
  SET suspended_at = CASE WHEN p_suspend THEN now() ELSE NULL END,
      suspension_reason = CASE WHEN p_suspend THEN left(COALESCE(p_reason, 'Suspension administrative'), 500) ELSE NULL END
  WHERE id = p_entitlement_id
  RETURNING user_id, book_id INTO v_user_id, v_book_id;
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Entitlement not found'; END IF;

  INSERT INTO public.admin_audit_logs(actor_user_id, action, target_type, target_id, details)
  VALUES (v_admin_id, CASE WHEN p_suspend THEN 'ENTITLEMENT_SUSPENDED' ELSE 'ENTITLEMENT_RESTORED' END,
    'library_entitlement', p_entitlement_id,
    jsonb_build_object('user_id', v_user_id, 'book_id', v_book_id, 'reason', left(COALESCE(p_reason, ''), 500)));
END;
$$;

REVOKE ALL ON FUNCTION public.iqraa_admin_list_entitlements() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.iqraa_set_entitlement_status(UUID, BOOLEAN, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.iqraa_admin_list_entitlements() TO authenticated;
GRANT EXECUTE ON FUNCTION public.iqraa_set_entitlement_status(UUID, BOOLEAN, TEXT) TO authenticated;

COMMIT;
