-- Admin customer directory and reversible account suspension.
BEGIN;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS disabled_reason TEXT;

CREATE OR REPLACE FUNCTION public.iqraa_admin_list_customers()
RETURNS TABLE (
  customer_id UUID,
  email VARCHAR,
  display_name VARCHAR,
  created_at TIMESTAMPTZ,
  disabled_at TIMESTAMPTZ,
  disabled_reason TEXT,
  owned_books BIGINT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.iqraa_is_admin() THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  RETURN QUERY
  SELECT u.id, u.email, COALESCE(u.display_name, ''), u.created_at, u.disabled_at, u.disabled_reason,
         (SELECT count(*) FROM public.library_entitlements e WHERE e.user_id = u.id AND e.suspended_at IS NULL)
  FROM public.users u
  WHERE u.role = 'CUSTOMER'
  ORDER BY u.created_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.iqraa_set_customer_status(
  p_customer_id UUID,
  p_disable BOOLEAN,
  p_reason TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID;
  v_email TEXT;
BEGIN
  SELECT id INTO v_admin_id FROM public.users
  WHERE auth_user_id = auth.uid() AND role = 'ADMIN' AND disabled_at IS NULL;
  IF v_admin_id IS NULL THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  IF p_customer_id = v_admin_id THEN RAISE EXCEPTION 'Cannot suspend the current administrator'; END IF;

  UPDATE public.users
  SET disabled_at = CASE WHEN p_disable THEN now() ELSE NULL END,
      disabled_reason = CASE WHEN p_disable THEN left(COALESCE(p_reason, 'Suspension administrative'), 500) ELSE NULL END
  WHERE id = p_customer_id AND role = 'CUSTOMER'
  RETURNING email INTO v_email;
  IF v_email IS NULL THEN RAISE EXCEPTION 'Customer not found'; END IF;

  INSERT INTO public.admin_audit_logs(actor_user_id, action, target_type, target_id, details)
  VALUES (v_admin_id, CASE WHEN p_disable THEN 'CUSTOMER_SUSPENDED' ELSE 'CUSTOMER_RESTORED' END,
    'customer', p_customer_id, jsonb_build_object('email', v_email, 'reason', left(COALESCE(p_reason, ''), 500)));
END;
$$;

REVOKE ALL ON FUNCTION public.iqraa_admin_list_customers() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.iqraa_set_customer_status(UUID, BOOLEAN, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.iqraa_admin_list_customers() TO authenticated;
GRANT EXECUTE ON FUNCTION public.iqraa_set_customer_status(UUID, BOOLEAN, TEXT) TO authenticated;
COMMIT;
