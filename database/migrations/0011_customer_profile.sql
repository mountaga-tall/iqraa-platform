-- Allow customers to edit their own display name without exposing direct table updates.
CREATE OR REPLACE FUNCTION public.iqraa_update_profile(p_display_name TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name TEXT := trim(COALESCE(p_display_name, ''));
BEGIN
  IF length(v_name) < 2 OR length(v_name) > 160 THEN
    RAISE EXCEPTION 'Display name must contain 2 to 160 characters';
  END IF;
  UPDATE public.users
  SET display_name = v_name
  WHERE auth_user_id = auth.uid() AND disabled_at IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'Account unavailable'; END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.iqraa_update_profile(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.iqraa_update_profile(TEXT) TO authenticated;
