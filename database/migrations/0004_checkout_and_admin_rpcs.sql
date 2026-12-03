-- IQRAA secure checkout, manual payment review and admin primitives.
BEGIN;

-- SECURITY DEFINER helper avoids recursive RLS checks when policies need to know admin role.
CREATE OR REPLACE FUNCTION public.iqraa_is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE auth_user_id = auth.uid()
      AND role = 'ADMIN'
      AND disabled_at IS NULL
  );
$$;
REVOKE ALL ON FUNCTION public.iqraa_is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.iqraa_is_admin() TO authenticated;

DROP POLICY IF EXISTS "Admins manage profiles" ON public.users;

CREATE TABLE IF NOT EXISTS public.payment_settings (
  id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id = TRUE),
  wave_instructions TEXT NOT NULL DEFAULT '',
  orange_money_instructions TEXT NOT NULL DEFAULT '',
  support_email VARCHAR(320) NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.payment_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users read payment instructions" ON public.payment_settings;
CREATE POLICY "Authenticated users read payment instructions" ON public.payment_settings
FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Admins update payment instructions" ON public.payment_settings;
CREATE POLICY "Admins update payment instructions" ON public.payment_settings
FOR ALL TO authenticated USING (public.iqraa_is_admin()) WITH CHECK (public.iqraa_is_admin());
INSERT INTO public.payment_settings (id) VALUES (TRUE) ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.iqraa_create_order(p_book_id UUID)
RETURNS TABLE(order_id UUID, order_number BIGINT, total_amount BIGINT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_price BIGINT;
  v_title TEXT;
  v_order_id UUID;
  v_order_number BIGINT;
BEGIN
  SELECT id INTO v_user_id FROM public.users
  WHERE auth_user_id = auth.uid() AND disabled_at IS NULL;
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  IF EXISTS (SELECT 1 FROM public.library_entitlements WHERE user_id = v_user_id AND book_id = p_book_id AND suspended_at IS NULL) THEN
    RAISE EXCEPTION 'Book already belongs to your library';
  END IF;

  SELECT b.price_xof, t.title INTO v_price, v_title
  FROM public.books b
  JOIN public.book_translations t ON t.book_id = b.id AND t.locale = 'fr'
  WHERE b.id = p_book_id AND b.status = 'PUBLISHED'
  LIMIT 1;
  IF v_price IS NULL THEN RAISE EXCEPTION 'Book is not available'; END IF;

  INSERT INTO public.orders(user_id, total_amount, status)
  VALUES (v_user_id, v_price, 'PENDING_PAYMENT')
  RETURNING id, orders.order_number INTO v_order_id, v_order_number;

  INSERT INTO public.order_items(order_id, book_id, book_title_snapshot, unit_price_xof)
  VALUES (v_order_id, p_book_id, v_title, v_price);

  RETURN QUERY SELECT v_order_id, v_order_number, v_price;
END;
$$;

CREATE OR REPLACE FUNCTION public.iqraa_submit_payment(
  p_order_id UUID,
  p_method payment_method,
  p_reference TEXT,
  p_phone TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_payment_id UUID;
BEGIN
  SELECT id INTO v_user_id FROM public.users
  WHERE auth_user_id = auth.uid() AND disabled_at IS NULL;
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF length(trim(p_reference)) < 4 OR length(trim(p_reference)) > 180 THEN
    RAISE EXCEPTION 'Invalid transaction reference';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.orders
    WHERE id = p_order_id AND user_id = v_user_id AND status IN ('PENDING_PAYMENT','UNDER_REVIEW')
  ) THEN RAISE EXCEPTION 'Order not available for payment submission'; END IF;

  INSERT INTO public.payment_submissions(order_id, method, transaction_reference, payer_phone)
  VALUES (p_order_id, p_method, trim(p_reference), NULLIF(trim(p_phone), ''))
  RETURNING id INTO v_payment_id;

  UPDATE public.orders SET status = 'UNDER_REVIEW', updated_at = now() WHERE id = p_order_id;
  RETURN v_payment_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.iqraa_review_payment(
  p_submission_id UUID,
  p_approve BOOLEAN,
  p_note TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID;
  v_order_id UUID;
  v_order_user UUID;
  v_payment_status payment_status;
BEGIN
  SELECT id INTO v_admin_id FROM public.users
  WHERE auth_user_id = auth.uid() AND role = 'ADMIN' AND disabled_at IS NULL;
  IF v_admin_id IS NULL THEN RAISE EXCEPTION 'Administrator access required'; END IF;

  SELECT ps.order_id, ps.status, o.user_id
  INTO v_order_id, v_payment_status, v_order_user
  FROM public.payment_submissions ps
  JOIN public.orders o ON o.id = ps.order_id
  WHERE ps.id = p_submission_id
  FOR UPDATE OF ps, o;

  IF v_order_id IS NULL THEN RAISE EXCEPTION 'Payment submission not found'; END IF;
  IF v_payment_status <> 'SUBMITTED' THEN RAISE EXCEPTION 'Payment has already been reviewed'; END IF;

  UPDATE public.payment_submissions
  SET status = CASE WHEN p_approve THEN 'APPROVED'::payment_status ELSE 'REJECTED'::payment_status END,
      reviewed_by = v_admin_id, reviewed_at = now(), review_note = left(p_note, 1000)
  WHERE id = p_submission_id;

  IF p_approve THEN
    UPDATE public.orders SET status = 'PAID', paid_at = now(), updated_at = now() WHERE id = v_order_id;
    INSERT INTO public.library_entitlements(user_id, book_id, order_item_id)
    SELECT v_order_user, oi.book_id, oi.id
    FROM public.order_items oi
    WHERE oi.order_id = v_order_id
    ON CONFLICT (user_id, book_id) DO NOTHING;
  ELSE
    UPDATE public.orders SET status = 'REJECTED', updated_at = now() WHERE id = v_order_id;
  END IF;

  INSERT INTO public.admin_audit_logs(actor_user_id, action, target_type, target_id, details)
  VALUES (v_admin_id, CASE WHEN p_approve THEN 'PAYMENT_APPROVED' ELSE 'PAYMENT_REJECTED' END,
    'payment_submission', p_submission_id, jsonb_build_object('order_id', v_order_id, 'note', left(p_note, 1000)));
END;
$$;

GRANT EXECUTE ON FUNCTION public.iqraa_create_order(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.iqraa_submit_payment(UUID, payment_method, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.iqraa_review_payment(UUID, BOOLEAN, TEXT) TO authenticated;

COMMIT;
