CREATE OR REPLACE FUNCTION public.validate_supervisor_school()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  supervisor_dept text;
  school_dept text;
BEGIN
  SELECT dept_id INTO supervisor_dept FROM public.supervisors WHERE id = NEW.supervisor_id;
  SELECT dept_id INTO school_dept FROM public.schools WHERE id = NEW.school_id;
  IF supervisor_dept IS NULL OR school_dept IS NULL OR supervisor_dept <> school_dept THEN
    RAISE EXCEPTION 'A supervisor can only be linked to a school in the same department';
  END IF;
  RETURN NEW;
END;
$$;
COMMENT ON COLUMN public.schools.type IS 'DEPRECATED: all schools are general; supervisor_schools defines each supervisor selected schools. Retained for compatibility with older clients.';