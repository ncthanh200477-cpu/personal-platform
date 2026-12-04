CREATE TABLE IF NOT EXISTS public.lab_progress (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lab_type text NOT NULL,
  topic_id text NOT NULL,
  score integer NOT NULL DEFAULT 0 CHECK (score >= 0),
  completed_ids text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.lab_progress
  ADD COLUMN IF NOT EXISTS topic_id text NOT NULL DEFAULT 'default',
  ADD COLUMN IF NOT EXISTS score integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS completed_ids text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE UNIQUE INDEX IF NOT EXISTS lab_progress_user_lab_topic_uidx
  ON public.lab_progress (user_id, lab_type, topic_id);

ALTER TABLE public.lab_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS lab_progress_members_manage_own_rows ON public.lab_progress;

CREATE POLICY lab_progress_members_manage_own_rows
  ON public.lab_progress
  FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

REVOKE ALL ON public.lab_progress FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lab_progress TO authenticated;
