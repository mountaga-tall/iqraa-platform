-- IQRAA transactional order and manual-payment RPCs.
-- Apply after 0002_supabase_auth_and_rls.sql.

BEGIN;

CREATE OR REPLACE FUNCTION public.create_order_for_book(p_book_id uuid)
RETURNS TABLE(order_id uuid, order_number bigint, total_amount bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_book public.books%ROWTYPE;
  v_title text;
  v_order_id uuid;
  v_order_number bigint;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'authentication_required' USING ERRCODE = '28000'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.users u WHERE u.id = v_user_id AND u.disabled_at IS NULL) THEN
    RAISE EXCEPTION 'account_unavailable' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_book FROM public.books WHERE id = p_book_id AND status = 'PUBLISHED' FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'book_unavailable' USING ERRCODE = 'P0002'; END IF;

  SELECT title INTO v_title FROM public.book_translations
  WHERE book_id = p_book_id ORDER BY CASE locale WHEN 'fr' THEN 0 WHEN 'en' THEN 1 ELSE 2 END LIMIT 1;
  IF v_title IS NULL THEN RAISE EXCEPTION 'book_translation_missing'; END IF;

  INSERT INTO public.orders(user_id, total_amount)
  VALUES (v_user_id, v_book.price_xof)
  RETURNING id, orders.order_number INTO v_order_id, v_order_number;

  INSERT INTO public.order_items(order_id, book_id, book_title_snapshot, unit_price_xof)
  VALUES (v_order_id, p_book_id, v_title, v_book.price_xof);

  RETURN QUERY SELECT v_order_id, v_order_number, v_book.price_xof;
END;
$$;

CREATE OR REPLACE FUNCTION public.submit_payment_for_order(
  p_order_id uuid,
  p_method public.payment_method,
  p_transaction_reference text,
  p_payer_phone text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_submission_id uuid;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'authentication_required' USING ERRCODE = '28000'; END IF;
  IF p_transaction_reference IS NULL OR length(trim(p_transaction_reference)) < 4 OR length(trim(p_transaction_reference)) > 180 THEN
    RAISE EXCEPTION 'invalid_transaction_reference';
  END IF;

  UPDATE public.orders SET status = 'UNDER_REVIEW'
  WHERE id = p_order_id AND user_id = v_user_id AND status IN ('PENDING_PAYMENT', 'REJECTED');
  IF NOT FOUND THEN RAISE EXCEPTION 'order_unavailable_or_already_submitted'; END IF;

  INSERT INTO public.payment_submissions(order_id, method, transaction_reference, payer_phone)
  VALUES (p_order_id, p_method, trim(p_transaction_reference), NULLIF(trim(p_payer_phone), ''))
  RETURNING id INTO v_submission_id;

  RETURN v_submission_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.review_payment_submission(
  p_submission_id uuid,
  p_admin_id uuid,
  p_approve boolean,
  p_review_note text DEFAULT NULL
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_submission public.payment_submissions%ROWTYPE;
  v_order public.orders%ROWTYPE;
  v_new_status public.payment_status;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.users WHERE id = p_admin_id AND role = 'ADMIN' AND disabled_at IS NULL) THEN
    RAISE EXCEPTION 'admin_required' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_submission FROM public.payment_submissions WHERE id = p_submission_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'payment_not_found' USING ERRCODE = 'P0002'; END IF;
  IF v_submission.status <> 'SUBMITTED' THEN RAISE EXCEPTION 'payment_already_reviewed'; END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = v_submission.order_id FOR UPDATE;
  IF NOT FOUND OR v_order.status <> 'UNDER_REVIEW' THEN RAISE EXCEPTION 'order_not_reviewable'; END IF;

  v_new_status := CASE WHEN p_approve THEN 'APPROVED'::public.payment_status ELSE 'REJECTED'::public.payment_status END;

  UPDATE public.payment_submissions
  SET status = v_new_status, reviewed_by = p_admin_id, reviewed_at = now(), review_note = left(COALESCE(p_review_note, ''), 2000)
  WHERE id = p_submission_id;

  IF p_approve THEN
    UPDATE public.orders SET status = 'PAID', paid_at = now() WHERE id = v_order.id;
    INSERT INTO public.library_entitlements(user_id, book_id, order_item_id)
    SELECT v_order.user_id, oi.book_id, oi.id
    FROM public.order_items oi
    WHERE oi.order_id = v_order.id
    ON CONFLICT (user_id, book_id) DO NOTHING;
  ELSE
    UPDATE public.orders SET status = 'REJECTED' WHERE id = v_order.id;
  END IF;

  INSERT INTO public.admin_audit_logs(actor_user_id, action, target_type, target_id, details)
  VALUES (p_admin_id, CASE WHEN p_approve THEN 'PAYMENT_APPROVED' ELSE 'PAYMENT_REJECTED' END,
          'PAYMENT_SUBMISSION', p_submission_id,
          jsonb_build_object('order_id', v_order.id, 'note', left(COALESCE(p_review_note, ''), 2000)));

  RETURN v_new_status::text;
END;
$$;

REVOKE ALL ON FUNCTION public.review_payment_submission(uuid, uuid, boolean, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.review_payment_submission(uuid, uuid, boolean, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.create_order_for_book(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_payment_for_order(uuid, public.payment_method, text, text) TO authenticated;

COMMIT;
