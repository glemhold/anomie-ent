-- MANUAL LOVABLE-MANAGED DATABASE FOLLOW-UP — NOT A MIGRATION
--
-- Apply only through the authorized Lovable Cloud database workflow.
-- Do not put this file in drizzle/ or supabase/migrations/.
-- This transaction verifies the supplied owner identity and admin row before
-- replacing the existing role trigger/admin predicate, and adds a database
-- guard for payment methods disabled in site_settings.
--
-- Owner: glemalicious@gmail.com
-- auth.users.id: 11f51d39-972c-4fdc-b736-2b25433bee72
-- user_roles.id: 4ae1142f-e850-4b5c-8e50-ba850af54dfd

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM auth.users
    WHERE id = '11f51d39-972c-4fdc-b736-2b25433bee72'::uuid
      AND lower(email) = 'glemalicious@gmail.com'
      AND email_confirmed_at IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'Owner auth.users record did not match; no changes applied';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE id = '4ae1142f-e850-4b5c-8e50-ba850af54dfd'::uuid
      AND user_id = '11f51d39-972c-4fdc-b736-2b25433bee72'::uuid
      AND role = 'admin'
  ) THEN
    RAISE EXCEPTION 'Owner admin record did not match; no changes applied';
  END IF;
END
$$;

CREATE OR REPLACE FUNCTION public.handle_first_admin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF new.id = '11f51d39-972c-4fdc-b736-2b25433bee72'::uuid
     AND lower(new.email) = 'glemalicious@gmail.com'
     AND new.email_confirmed_at IS NOT NULL THEN
    INSERT INTO public.user_roles(user_id, role)
    VALUES (new.id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  RETURN new;
END
$$;

REVOKE EXECUTE ON FUNCTION public.handle_first_admin()
FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created_admin ON auth.users;
CREATE TRIGGER on_auth_user_created_admin
AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_first_admin();

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() = '11f51d39-972c-4fdc-b736-2b25433bee72'::uuid
    AND public.has_role(auth.uid(), 'admin')
    AND EXISTS (
      SELECT 1
      FROM auth.users u
      WHERE u.id = auth.uid()
        AND lower(u.email) = 'glemalicious@gmail.com'
        AND u.email_confirmed_at IS NOT NULL
    )
    AND EXISTS (
      SELECT 1
      FROM jsonb_array_elements(coalesce(auth.jwt()->'amr', '[]'::jsonb)) method
      WHERE method->>'method' = 'oauth'
    )
$$;

CREATE OR REPLACE FUNCTION public.enforce_enabled_payment_method()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  configured text;
  allowed_methods text[];
BEGIN
  SELECT value
  INTO configured
  FROM public.site_settings
  WHERE key = 'payment_methods';

  -- No setting means the existing checkout defaults to both supported methods.
  IF NOT FOUND THEN
    RETURN new;
  END IF;

  SELECT array_agg(DISTINCT btrim(method))
  INTO allowed_methods
  FROM unnest(string_to_array(coalesce(configured, ''), ',')) AS enabled(method)
  WHERE btrim(method) IN ('cashapp', 'zelle');

  IF coalesce(cardinality(allowed_methods), 0) = 0 THEN
    RAISE EXCEPTION 'No valid checkout payment methods are configured';
  END IF;

  IF NOT (new.payment_method::text = ANY(allowed_methods)) THEN
    RAISE EXCEPTION 'This payment method is not enabled for checkout';
  END IF;

  RETURN new;
END
$$;

REVOKE EXECUTE ON FUNCTION public.enforce_enabled_payment_method()
FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS orders_enforce_enabled_payment_method ON public.orders;
CREATE TRIGGER orders_enforce_enabled_payment_method
BEFORE INSERT ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.enforce_enabled_payment_method();

COMMIT;

-- After applying, verify the owner predicate and try an unauthorized session.
-- RLS policies already calling public.is_admin() will use the UUID-bound result.
-- Test a disallowed method through public.place_order with valid test data:
-- it must fail before an order is committed and stock remains unchanged.
--
-- Inspect the existing media bucket's limits before changing them:
-- SELECT id, public, file_size_limit, allowed_mime_types
-- FROM storage.buckets WHERE id = 'media';
-- Keep the existing storage.objects RLS policies; they also call is_admin().
