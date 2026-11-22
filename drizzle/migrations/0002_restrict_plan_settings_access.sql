DROP POLICY IF EXISTS "Signed-in users read plan settings" ON public.settings;

CREATE POLICY "Departments read plan settings"
ON public.settings
FOR SELECT
TO authenticated
USING (
  id = true
  AND public.has_role(auth.uid(), 'dept')
);