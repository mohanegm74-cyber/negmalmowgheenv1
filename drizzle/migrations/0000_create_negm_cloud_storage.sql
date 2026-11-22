CREATE TYPE public.app_role AS ENUM ('admin', 'dept');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  admin_name text NOT NULL DEFAULT 'إدارة أبوحماد التعليمية',
  start_date text NOT NULL DEFAULT '',
  end_date text NOT NULL DEFAULT '',
  month text NOT NULL DEFAULT '',
  holidays text[] NOT NULL DEFAULT '{}',
  designer text NOT NULL DEFAULT 'محمد نجم',
  followup_manager text NOT NULL DEFAULT 'مدير المتابعة',
  general_manager text NOT NULL DEFAULT 'المدير العام',
  copyright text NOT NULL DEFAULT 'وكيل أول وزارة التربية والتعليم بالشرقية الأستاذ محمد رمضان غريب'
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.settings TO authenticated;
GRANT ALL ON public.settings TO service_role;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.departments (
  id text PRIMARY KEY,
  name text NOT NULL,
  password text NOT NULL,
  first_supervisor text NOT NULL DEFAULT '',
  academic_year text NOT NULL DEFAULT '',
  saturday_work boolean NOT NULL DEFAULT false,
  meeting_day integer NOT NULL DEFAULT 4,
  meeting_freq text NOT NULL DEFAULT 'none',
  holidays text[] NOT NULL DEFAULT '{}'
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.departments TO authenticated;
GRANT ALL ON public.departments TO service_role;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.schools (
  id text PRIMARY KEY,
  name text NOT NULL,
  type text NOT NULL,
  address text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  dept_id text NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.schools TO authenticated;
GRANT ALL ON public.schools TO service_role;
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.supervisors (
  id text PRIMARY KEY,
  dept_id text NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  name text NOT NULL,
  job text NOT NULL DEFAULT '',
  decision text NOT NULL DEFAULT '',
  code text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  national_id text NOT NULL DEFAULT '',
  qualification text NOT NULL DEFAULT '',
  qual_date text NOT NULL DEFAULT '',
  work_days integer[] NOT NULL DEFAULT '{}'
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.supervisors TO authenticated;
GRANT ALL ON public.supervisors TO service_role;
ALTER TABLE public.supervisors ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.supervisor_schools (
  supervisor_id text NOT NULL REFERENCES public.supervisors(id) ON DELETE CASCADE,
  school_id text NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  PRIMARY KEY (supervisor_id, school_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.supervisor_schools TO authenticated;
GRANT ALL ON public.supervisor_schools TO service_role;
ALTER TABLE public.supervisor_schools ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.distributions (
  id text PRIMARY KEY,
  dept_id text NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  month text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  sent boolean NOT NULL DEFAULT false,
  grid jsonb NOT NULL DEFAULT '{}'::jsonb
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.distributions TO authenticated;
GRANT ALL ON public.distributions TO service_role;
ALTER TABLE public.distributions ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.notices (
  id text PRIMARY KEY,
  dept_id text NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  text text NOT NULL,
  at timestamptz NOT NULL DEFAULT now(),
  read boolean NOT NULL DEFAULT false
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notices TO authenticated;
GRANT ALL ON public.notices TO service_role;
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.archive (
  id text PRIMARY KEY,
  kind text NOT NULL,
  label text NOT NULL,
  data jsonb NOT NULL,
  at timestamptz NOT NULL DEFAULT now(),
  dept_id text
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.archive TO authenticated;
GRANT ALL ON public.archive TO service_role;
ALTER TABLE public.archive ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.backups (
  id text PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  data text NOT NULL,
  auto boolean NOT NULL DEFAULT false
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.backups TO authenticated;
GRANT ALL ON public.backups TO service_role;
ALTER TABLE public.backups ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;

CREATE OR REPLACE FUNCTION public.current_department_id()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN coalesce(auth.jwt() ->> 'email', '') LIKE 'dept-%@negm.local'
    THEN nullif(substring(split_part(auth.jwt() ->> 'email', '@', 1) from 6), '')
    ELSE null
  END;
$$;
REVOKE ALL ON FUNCTION public.current_department_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_department_id() TO authenticated;

CREATE OR REPLACE FUNCTION public.can_access_dept(_dept_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(auth.uid(), 'admin')
    OR (public.has_role(auth.uid(), 'dept') AND public.current_department_id() = _dept_id);
$$;
REVOKE ALL ON FUNCTION public.can_access_dept(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_access_dept(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.validate_supervisor_school()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  supervisor_dept text;
  school_dept text;
  school_type text;
BEGIN
  SELECT dept_id INTO supervisor_dept FROM public.supervisors WHERE id = NEW.supervisor_id;
  SELECT dept_id, type INTO school_dept, school_type FROM public.schools WHERE id = NEW.school_id;
  IF supervisor_dept IS NULL OR school_dept IS NULL OR supervisor_dept <> school_dept OR school_type <> 'private' THEN
    RAISE EXCEPTION 'A supervisor can only be linked to a private school in the same department';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER validate_supervisor_school_link
BEFORE INSERT OR UPDATE ON public.supervisor_schools
FOR EACH ROW EXECUTE FUNCTION public.validate_supervisor_school();

CREATE POLICY "Users read their own roles and admins read all"
ON public.user_roles FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Signed-in users read plan settings"
ON public.settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage plan settings"
ON public.settings FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins manage all departments"
ON public.departments FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Departments read and update their own record"
ON public.departments FOR SELECT TO authenticated
USING (public.current_department_id() = id);
CREATE POLICY "Departments update their own settings"
ON public.departments FOR UPDATE TO authenticated
USING (public.current_department_id() = id)
WITH CHECK (public.current_department_id() = id);

CREATE POLICY "Admins manage all schools"
ON public.schools FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Departments manage their own schools"
ON public.schools FOR ALL TO authenticated
USING (public.can_access_dept(dept_id))
WITH CHECK (public.can_access_dept(dept_id));

CREATE POLICY "Admins manage all supervisors"
ON public.supervisors FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Departments manage their own supervisors"
ON public.supervisors FOR ALL TO authenticated
USING (public.can_access_dept(dept_id))
WITH CHECK (public.can_access_dept(dept_id));

CREATE POLICY "Admins manage all private school links"
ON public.supervisor_schools FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Departments manage their own private school links"
ON public.supervisor_schools FOR ALL TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.supervisors s
  WHERE s.id = supervisor_id AND public.can_access_dept(s.dept_id)
))
WITH CHECK (EXISTS (
  SELECT 1 FROM public.supervisors s
  WHERE s.id = supervisor_id AND public.can_access_dept(s.dept_id)
));

CREATE POLICY "Admins manage all distributions"
ON public.distributions FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Departments read their own distributions"
ON public.distributions FOR SELECT TO authenticated
USING (public.can_access_dept(dept_id));

CREATE POLICY "Admins manage all notices"
ON public.notices FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Departments read and update their own notices"
ON public.notices FOR SELECT TO authenticated
USING (public.can_access_dept(dept_id));
CREATE POLICY "Departments mark their own notices read"
ON public.notices FOR UPDATE TO authenticated
USING (public.can_access_dept(dept_id))
WITH CHECK (public.can_access_dept(dept_id));

CREATE POLICY "Admins manage the whole archive"
ON public.archive FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Departments manage their own archive entries"
ON public.archive FOR ALL TO authenticated
USING (dept_id IS NOT NULL AND public.can_access_dept(dept_id))
WITH CHECK (dept_id IS NOT NULL AND public.can_access_dept(dept_id));

CREATE POLICY "Admins manage backups"
ON public.backups FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE VIEW public.public_directory AS
SELECT id, name FROM public.departments;
GRANT SELECT ON public.public_directory TO anon, authenticated;

CREATE VIEW public.public_login_settings AS
SELECT admin_name, designer, followup_manager, general_manager, copyright
FROM public.settings;
GRANT SELECT ON public.public_login_settings TO anon, authenticated;

ALTER PUBLICATION supabase_realtime ADD TABLE public.settings;
ALTER PUBLICATION supabase_realtime ADD TABLE public.departments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.schools;
ALTER PUBLICATION supabase_realtime ADD TABLE public.supervisors;
ALTER PUBLICATION supabase_realtime ADD TABLE public.supervisor_schools;
ALTER PUBLICATION supabase_realtime ADD TABLE public.distributions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notices;
ALTER PUBLICATION supabase_realtime ADD TABLE public.archive;
ALTER PUBLICATION supabase_realtime ADD TABLE public.backups;