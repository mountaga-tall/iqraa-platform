-- Permit a customer to submit a new transaction reference after a rejected payment.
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
    WHERE id = p_order_id AND user_id = v_user_id
      AND status IN ('PENDING_PAYMENT','UNDER_REVIEW','REJECTED')
  ) THEN RAISE EXCEPTION 'Order not available for payment submission'; END IF;

  INSERT INTO public.payment_submissions(order_id, method, transaction_reference, payer_phone)
  VALUES (p_order_id, p_method, trim(p_reference), NULLIF(trim(p_phone), ''))
  RETURNING id INTO v_payment_id;

  UPDATE public.orders SET status = 'UNDER_REVIEW', updated_at = now() WHERE id = p_order_id;
  RETURN v_payment_id;
END;
$$;
GRANT EXECUTE ON FUNCTION public.iqraa_submit_payment(UUID, payment_method, TEXT, TEXT) TO authenticated;
