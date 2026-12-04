CREATE TABLE IF NOT EXISTS public.cv_profile (
  id text PRIMARY KEY CHECK (id = 'main'),
  data_vi jsonb NOT NULL,
  data_en jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.cv_profile
  ADD COLUMN IF NOT EXISTS data_vi jsonb NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS data_en jsonb NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.cv_profile ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS cv_profile_public_read ON public.cv_profile;
CREATE POLICY cv_profile_public_read
  ON public.cv_profile
  FOR SELECT
  TO anon, authenticated
  USING (id = 'main');

REVOKE ALL ON public.cv_profile FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.cv_profile TO anon, authenticated;
GRANT ALL ON public.cv_profile TO service_role;
