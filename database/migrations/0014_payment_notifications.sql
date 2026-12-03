-- In-app notifications for payment decisions, localized by the customer interface.
BEGIN;

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  type VARCHAR(60) NOT NULL,
  reference_id UUID,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notifications_user_created_idx ON public.notifications(user_id, created_at DESC);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Customers read own notifications" ON public.notifications;
CREATE POLICY "Customers read own notifications" ON public.notifications
FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.users u WHERE u.id = notifications.user_id AND u.auth_user_id = auth.uid()));

CREATE OR REPLACE FUNCTION public.iqraa_notify_payment_decision()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
BEGIN
  IF OLD.status = 'SUBMITTED' AND NEW.status IN ('APPROVED','REJECTED') THEN
    SELECT user_id INTO v_user_id FROM public.orders WHERE id = NEW.order_id;
    IF v_user_id IS NOT NULL THEN
      INSERT INTO public.notifications(user_id, type, reference_id)
      VALUES (v_user_id, CASE WHEN NEW.status = 'APPROVED' THEN 'PAYMENT_APPROVED' ELSE 'PAYMENT_REJECTED' END, NEW.order_id);
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS iqraa_payment_decision_notification ON public.payment_submissions;
CREATE TRIGGER iqraa_payment_decision_notification
AFTER UPDATE OF status ON public.payment_submissions
FOR EACH ROW EXECUTE FUNCTION public.iqraa_notify_payment_decision();

CREATE OR REPLACE FUNCTION public.iqraa_mark_notification_read(p_notification_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
BEGIN
  SELECT id INTO v_user_id FROM public.users
  WHERE auth_user_id = auth.uid() AND disabled_at IS NULL;
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  UPDATE public.notifications SET read_at = now()
  WHERE id = p_notification_id AND user_id = v_user_id;
END;
$$;
REVOKE ALL ON FUNCTION public.iqraa_mark_notification_read(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.iqraa_mark_notification_read(UUID) TO authenticated;

COMMIT;
