-- =============================================================================
-- MOVE SQUAD — Phase 4 Migration: Analytics Views & Private Progress Photos
-- =============================================================================

-- 1. Weekly Workout Frequency, Tonnage & Distance Rollup
CREATE OR REPLACE VIEW public.user_weekly_summary
WITH (security_invoker = true) AS
SELECT
  w.user_id,
  DATE_TRUNC('week', w.started_at)::DATE AS week_start,
  COUNT(*) AS workout_count,
  COALESCE(SUM(w.total_volume_kg), 0) AS total_volume_kg,
  COALESCE(SUM(w.total_sets), 0) AS total_sets,
  ROUND(COALESCE(SUM(w.distance_meters), 0) / 1000.0, 2) AS total_distance_km,
  COALESCE(SUM(w.pr_count), 0) AS total_prs
FROM public.workouts w
GROUP BY w.user_id, DATE_TRUNC('week', w.started_at)::DATE;

-- 2. Per-Exercise Progression History (Estimated 1RM via Epley & Max Weight)
CREATE OR REPLACE VIEW public.user_exercise_progression
WITH (security_invoker = true) AS
SELECT
  ws.user_id,
  ws.exercise_id,
  e.name AS exercise_name,
  ws.workout_id,
  DATE_TRUNC('day', ws.completed_at)::DATE AS session_date,
  MAX(ws.weight_kg) AS max_weight_kg,
  MAX(ws.estimated_1rm_kg) AS best_e1rm_kg,
  SUM(ws.set_volume_kg) AS session_volume_kg,
  COUNT(*) AS working_sets
FROM public.workout_sets ws
JOIN public.exercises e ON e.id = ws.exercise_id
WHERE ws.is_completed = TRUE
  AND ws.set_type <> 'warmup'
GROUP BY ws.user_id, ws.exercise_id, e.name, ws.workout_id, DATE_TRUNC('day', ws.completed_at)::DATE;

-- 3. Private Progress Photos Helper Table (strictly owner-scoped)
CREATE TABLE IF NOT EXISTS public.progress_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL, -- Bucket: progress-photos ('{user_id}/{uuid}.jpg')
  pose_label TEXT DEFAULT 'Front',
  body_weight_kg NUMERIC(6, 2),
  taken_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT CHECK (char_length(notes) <= 200),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_progress_photos_user
  ON public.progress_photos (user_id, taken_at DESC);

ALTER TABLE public.progress_photos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Progress photos metadata strictly readable by owner"
  ON public.progress_photos FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Progress photos metadata strictly insertable by owner"
  ON public.progress_photos FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Progress photos metadata strictly deletable by owner"
  ON public.progress_photos FOR DELETE
  USING (auth.uid() = user_id);
