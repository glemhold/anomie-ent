CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
 SELECT public.has_role(auth.uid(), 'admin')
 AND EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid() AND lower(u.email) = 'glemalicious@gmail.com' AND u.email_confirmed_at IS NOT NULL)
 AND EXISTS (SELECT 1 FROM jsonb_array_elements(coalesce(auth.jwt()->'amr', '[]'::jsonb)) method WHERE method->>'method' = 'oauth')
$$;