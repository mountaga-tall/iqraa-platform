-- Optional private payment evidence. A proof never approves a payment by itself.
BEGIN;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('payment-proofs', 'payment-proofs', false, 5242880, ARRAY['image/jpeg','image/png','image/webp','application/pdf'])
ON CONFLICT (id) DO UPDATE SET public = false;

DROP POLICY IF EXISTS "Customers upload own payment proof" ON storage.objects;
CREATE POLICY "Customers upload own payment proof" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'payment-proofs'
  AND name LIKE auth.uid()::text || '/%'
  AND EXISTS (
    SELECT 1 FROM public.users u
    JOIN public.orders o ON o.user_id = u.id
    WHERE u.auth_user_id = auth.uid()
      AND u.disabled_at IS NULL
      AND o.id::text = split_part(storage.objects.name, '/', 2)
      AND o.status IN ('PENDING_PAYMENT','UNDER_REVIEW','REJECTED')
  )
);

DROP POLICY IF EXISTS "Customers and admins read payment proof" ON storage.objects;
CREATE POLICY "Customers and admins read payment proof" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'payment-proofs'
  AND (
    public.iqraa_is_admin()
    OR (
      name LIKE auth.uid()::text || '/%'
      AND EXISTS (
        SELECT 1 FROM public.users u
        JOIN public.orders o ON o.user_id = u.id
        WHERE u.auth_user_id = auth.uid()
          AND o.id::text = split_part(storage.objects.name, '/', 2)
      )
    )
  )
);

DROP FUNCTION IF EXISTS public.iqraa_submit_payment(UUID, payment_method, TEXT, TEXT);
CREATE OR REPLACE FUNCTION public.iqraa_submit_payment(
  p_order_id UUID,
  p_method payment_method,
  p_reference TEXT,
  p_phone TEXT DEFAULT NULL,
  p_proof_key TEXT DEFAULT NULL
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

  IF p_proof_key IS NOT NULL AND (
    p_proof_key NOT LIKE auth.uid()::text || '/' || p_order_id::text || '/%'
    OR NOT EXISTS (
      SELECT 1 FROM storage.objects
      WHERE bucket_id = 'payment-proofs' AND name = p_proof_key
    )
  ) THEN RAISE EXCEPTION 'Payment proof not authorized'; END IF;

  INSERT INTO public.payment_submissions(order_id, method, transaction_reference, payer_phone, proof_object_key)
  VALUES (p_order_id, p_method, trim(p_reference), NULLIF(trim(p_phone), ''), p_proof_key)
  RETURNING id INTO v_payment_id;

  UPDATE public.orders SET status = 'UNDER_REVIEW', updated_at = now() WHERE id = p_order_id;
  RETURN v_payment_id;
END;
$$;
GRANT EXECUTE ON FUNCTION public.iqraa_submit_payment(UUID, payment_method, TEXT, TEXT, TEXT) TO authenticated;

COMMIT;
