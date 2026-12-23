-- =============================================================================
-- MOVE SQUAD — Normalized Relational Database Schema (PostgreSQL / Supabase)
-- Target: Gym & Strength Athletes (with full Dual Cardio/GPS support)
-- =============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- Fast fuzzy search for exercises & users

-- =============================================================================
-- ENUMS
-- =============================================================================

CREATE TYPE public.unit_system AS ENUM ('metric', 'imperial');
CREATE TYPE public.workout_visibility AS ENUM ('public', 'followers', 'private');
CREATE TYPE public.workout_type AS ENUM ('strength', 'run', 'cycle', 'walk', 'hybrid');
CREATE TYPE public.set_type AS ENUM ('warmup', 'working', 'drop', 'failure');
CREATE TYPE public.muscle_group AS ENUM (
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'forearms',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'core',
  'full_body',
  'cardio'
);
CREATE TYPE public.equipment_type AS ENUM (
  'barbell',
  'dumbbell',
  'machine',
  'cable',
  'bodyweight',
  'kettlebell',
  'ez_bar',
  'smith_machine',
  'band',
  'cardio_machine',
  'other'
);
CREATE TYPE public.club_role AS ENUM ('owner', 'admin', 'member');
CREATE TYPE public.challenge_metric AS ENUM (
  'total_volume_kg',
  'workout_count',
  'distance_km',
  'total_sets'
);

-- =============================================================================
-- HELPER: updated_at TRIGGER FUNCTION
-- =============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- =============================================================================
-- 1. PROFILES (extends auth.users)
-- =============================================================================

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9_]{3,24}$'),
  display_name TEXT NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 60),
  avatar_url TEXT,
  bio TEXT DEFAULT '' CHECK (char_length(bio) <= 280),
  location TEXT,
  primary_focus TEXT DEFAULT 'Powerbuilding',
  preferred_unit public.unit_system NOT NULL DEFAULT 'metric',
  default_visibility public.workout_visibility NOT NULL DEFAULT 'public',
  default_rest_seconds INTEGER NOT NULL DEFAULT 120 CHECK (default_rest_seconds BETWEEN 15 AND 600),
  -- Privacy Zone for GPS workouts (Phase 2): hides track points within radius of home/gym
  gps_privacy_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  gps_privacy_radius_m INTEGER NOT NULL DEFAULT 250 CHECK (gps_privacy_radius_m BETWEEN 0 AND 2000),
  -- Cached summary counters (updated by triggers for fast profile rendering)
  total_workouts INTEGER NOT NULL DEFAULT 0,
  total_volume_kg NUMERIC(14, 2) NOT NULL DEFAULT 0,
  total_distance_m NUMERIC(14, 2) NOT NULL DEFAULT 0,
  current_weekly_streak INTEGER NOT NULL DEFAULT 0,
  longest_weekly_streak INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_profiles_username_trgm ON public.profiles USING gin (username gin_trgm_ops);
CREATE INDEX idx_profiles_display_name_trgm ON public.profiles USING gin (display_name gin_trgm_ops);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create profile when a new Supabase Auth user registers
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  base_username TEXT;
  candidate TEXT;
  suffix INTEGER := 0;
BEGIN
  base_username := LOWER(REGEXP_REPLACE(
    COALESCE(NEW.raw_user_meta_data->>'username', SPLIT_PART(NEW.email, '@', 1), 'athlete'),
    '[^a-z0-9_]', '_', 'g'
  ));
  IF char_length(base_username) < 3 THEN
    base_username := base_username || '_lifter';
  END IF;
  base_username := LEFT(base_username, 20);
  candidate := base_username;

  WHILE EXISTS (SELECT 1 FROM public.profiles WHERE username = candidate) LOOP
    suffix := suffix + 1;
    candidate := LEFT(base_username, 20) || '_' || suffix::TEXT;
  END LOOP;

  INSERT INTO public.profiles (id, username, display_name, avatar_url)
  VALUES (
    NEW.id,
    candidate,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', candidate),
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =============================================================================
-- 2. FOLLOWS (Social Graph)
-- =============================================================================

CREATE TABLE public.follows (
  follower_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (follower_id, following_id),
  CONSTRAINT chk_no_self_follow CHECK (follower_id <> following_id)
);

CREATE INDEX idx_follows_following_id ON public.follows (following_id, created_at DESC);
CREATE INDEX idx_follows_follower_id ON public.follows (follower_id, created_at DESC);

-- =============================================================================
-- 3. CLUBS & CLUB MEMBERS
-- =============================================================================

CREATE TABLE public.clubs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 2 AND 80),
  slug TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '' CHECK (char_length(description) <= 500),
  cover_url TEXT,
  avatar_url TEXT,
  primary_sport public.workout_type NOT NULL DEFAULT 'strength',
  location TEXT,
  is_private BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  member_count INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_clubs_slug ON public.clubs (slug);
CREATE INDEX idx_clubs_primary_sport ON public.clubs (primary_sport);

CREATE TRIGGER trg_clubs_updated_at
  BEFORE UPDATE ON public.clubs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.club_members (
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role public.club_role NOT NULL DEFAULT 'member',
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (club_id, user_id)
);

CREATE INDEX idx_club_members_user ON public.club_members (user_id);

-- =============================================================================
-- 4. EXERCISES (Global Catalog + User Custom Exercises)
-- =============================================================================

CREATE TABLE public.exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 2 AND 100),
  primary_muscle public.muscle_group NOT NULL,
  secondary_muscles public.muscle_group[] NOT NULL DEFAULT '{}',
  equipment public.equipment_type NOT NULL DEFAULT 'barbell',
  movement_pattern TEXT, -- e.g., 'push', 'pull', 'hinge', 'squat', 'carry', 'isolation'
  instructions TEXT,
  is_compound BOOLEAN NOT NULL DEFAULT TRUE,
  is_custom BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_custom_exercise_owner CHECK (
    (is_custom = FALSE AND created_by IS NULL) OR (is_custom = TRUE AND created_by IS NOT NULL)
  )
);

CREATE INDEX idx_exercises_primary_muscle ON public.exercises (primary_muscle);
CREATE INDEX idx_exercises_equipment ON public.exercises (equipment);
CREATE INDEX idx_exercises_created_by ON public.exercises (created_by) WHERE is_custom = TRUE;
CREATE INDEX idx_exercises_name_trgm ON public.exercises USING gin (name gin_trgm_ops);

-- =============================================================================
-- 5. ROUTINES & ROUTINE EXERCISES (Splits & Shareable Templates)
-- =============================================================================

CREATE TABLE public.routines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  description TEXT DEFAULT '',
  split_label TEXT, -- e.g., 'Push', 'Pull', 'Legs', 'Upper A'
  estimated_minutes INTEGER CHECK (estimated_minutes BETWEEN 5 AND 300),
  visibility public.workout_visibility NOT NULL DEFAULT 'private',
  share_code TEXT UNIQUE,
  times_performed INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_routines_user ON public.routines (user_id, updated_at DESC);
CREATE INDEX idx_routines_share_code ON public.routines (share_code) WHERE share_code IS NOT NULL;

CREATE TRIGGER trg_routines_updated_at
  BEFORE UPDATE ON public.routines
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.routine_exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  routine_id UUID NOT NULL REFERENCES public.routines(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES public.exercises(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL CHECK (order_index >= 0),
  target_sets INTEGER NOT NULL DEFAULT 3 CHECK (target_sets BETWEEN 1 AND 20),
  target_reps_min INTEGER NOT NULL DEFAULT 6 CHECK (target_reps_min BETWEEN 1 AND 200),
  target_reps_max INTEGER NOT NULL DEFAULT 10 CHECK (target_reps_max >= target_reps_min),
  target_rpe NUMERIC(3, 1) CHECK (target_rpe BETWEEN 5.0 AND 10.0),
  rest_seconds INTEGER NOT NULL DEFAULT 120 CHECK (rest_seconds BETWEEN 15 AND 600),
  notes TEXT,
  superset_group INTEGER
);

CREATE INDEX idx_routine_exercises_routine ON public.routine_exercises (routine_id, order_index);

-- =============================================================================
-- 6. WORKOUTS (Dual Engine: Strength + Cardio/GPS)
-- =============================================================================

CREATE TABLE public.workouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  -- Client-generated idempotency key for safe offline-first queue retries
  client_id TEXT,
  routine_id UUID REFERENCES public.routines(id) ON DELETE SET NULL,
  club_id UUID REFERENCES public.clubs(id) ON DELETE SET NULL,
  workout_type public.workout_type NOT NULL DEFAULT 'strength',
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  caption TEXT DEFAULT '' CHECK (char_length(caption) <= 1000),
  visibility public.workout_visibility NOT NULL DEFAULT 'public',
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0),
  -- Strength summary caches
  total_volume_kg NUMERIC(14, 2) NOT NULL DEFAULT 0,
  total_sets INTEGER NOT NULL DEFAULT 0,
  total_reps INTEGER NOT NULL DEFAULT 0,
  pr_count INTEGER NOT NULL DEFAULT 0,
  -- Cardio / GPS summary caches (Phase 2)
  distance_meters NUMERIC(12, 2) NOT NULL DEFAULT 0,
  elevation_gain_m NUMERIC(10, 2) NOT NULL DEFAULT 0,
  avg_pace_sec_per_km NUMERIC(8, 2),
  avg_heart_rate_bpm INTEGER CHECK (avg_heart_rate_bpm BETWEEN 30 AND 250),
  route_polyline_encoded TEXT, -- Google/Mapbox encoded polyline (already privacy-trimmed)
  gps_privacy_applied BOOLEAN NOT NULL DEFAULT FALSE,
  -- Media
  photo_urls TEXT[] NOT NULL DEFAULT '{}',
  kudos_count INTEGER NOT NULL DEFAULT 0,
  comments_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_workouts_user_client_id UNIQUE (user_id, client_id)
);

-- Feed & timeline indexes
CREATE INDEX idx_workouts_feed_public ON public.workouts (started_at DESC)
  WHERE visibility = 'public';
CREATE INDEX idx_workouts_user_started ON public.workouts (user_id, started_at DESC);
CREATE INDEX idx_workouts_club_started ON public.workouts (club_id, started_at DESC)
  WHERE club_id IS NOT NULL;
CREATE INDEX idx_workouts_type_started ON public.workouts (workout_type, started_at DESC);

CREATE TRIGGER trg_workouts_updated_at
  BEFORE UPDATE ON public.workouts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =============================================================================
-- 7. WORKOUT EXERCISES & WORKOUT SETS
-- =============================================================================

CREATE TABLE public.workout_exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_id UUID NOT NULL REFERENCES public.workouts(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES public.exercises(id) ON DELETE RESTRICT,
  order_index INTEGER NOT NULL CHECK (order_index >= 0),
  notes TEXT,
  superset_group INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_workout_exercises_workout ON public.workout_exercises (workout_id, order_index);
CREATE INDEX idx_workout_exercises_exercise ON public.workout_exercises (exercise_id);

CREATE TABLE public.workout_sets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_exercise_id UUID NOT NULL REFERENCES public.workout_exercises(id) ON DELETE CASCADE,
  -- Denormalized columns for blazing-fast RLS, PR lookups & analytics queries
  workout_id UUID NOT NULL REFERENCES public.workouts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES public.exercises(id) ON DELETE RESTRICT,
  set_number INTEGER NOT NULL CHECK (set_number >= 1),
  set_type public.set_type NOT NULL DEFAULT 'working',
  weight_kg NUMERIC(8, 2) NOT NULL DEFAULT 0 CHECK (weight_kg >= 0),
  reps INTEGER NOT NULL DEFAULT 0 CHECK (reps >= 0 AND reps <= 500),
  rpe NUMERIC(3, 1) CHECK (rpe BETWEEN 5.0 AND 10.0),
  rir INTEGER CHECK (rir BETWEEN 0 AND 10),
  distance_meters NUMERIC(10, 2),
  duration_seconds INTEGER,
  is_completed BOOLEAN NOT NULL DEFAULT TRUE,
  -- PR flags computed on save
  is_pr_weight BOOLEAN NOT NULL DEFAULT FALSE,
  is_pr_1rm BOOLEAN NOT NULL DEFAULT FALSE,
  is_pr_volume BOOLEAN NOT NULL DEFAULT FALSE,
  -- Generated Epley Estimated 1RM: weight * (1 + reps/30)
  estimated_1rm_kg NUMERIC(10, 2) GENERATED ALWAYS AS (
    CASE
      WHEN weight_kg > 0 AND reps > 0 THEN
        ROUND(CASE WHEN reps = 1 THEN weight_kg ELSE weight_kg * (1 + reps::NUMERIC / 30.0) END, 2)
      ELSE 0
    END
  ) STORED,
  set_volume_kg NUMERIC(12, 2) GENERATED ALWAYS AS (
    ROUND(weight_kg * reps, 2)
  ) STORED,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_workout_sets_workout ON public.workout_sets (workout_id, workout_exercise_id, set_number);
CREATE INDEX idx_workout_sets_user_exercise_history ON public.workout_sets (user_id, exercise_id, completed_at DESC)
  WHERE is_completed = TRUE;
CREATE INDEX idx_workout_sets_user_completed ON public.workout_sets (user_id, completed_at DESC)
  WHERE is_completed = TRUE AND set_type <> 'warmup';

-- Trigger: recompute workout aggregate totals whenever sets change
CREATE OR REPLACE FUNCTION public.recompute_workout_totals()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_workout_id UUID;
BEGIN
  target_workout_id := COALESCE(NEW.workout_id, OLD.workout_id);

  UPDATE public.workouts w
  SET
    total_volume_kg = COALESCE(agg.volume_kg, 0),
    total_sets = COALESCE(agg.working_sets, 0),
    total_reps = COALESCE(agg.total_reps, 0),
    pr_count = COALESCE(agg.pr_count, 0)
  FROM (
    SELECT
      COALESCE(SUM(CASE WHEN is_completed AND set_type <> 'warmup' THEN set_volume_kg ELSE 0 END), 0) AS volume_kg,
      COUNT(*) FILTER (WHERE is_completed AND set_type <> 'warmup') AS working_sets,
      COALESCE(SUM(CASE WHEN is_completed AND set_type <> 'warmup' THEN reps ELSE 0 END), 0) AS total_reps,
      COUNT(*) FILTER (WHERE is_completed AND (is_pr_weight OR is_pr_1rm OR is_pr_volume)) AS pr_count
    FROM public.workout_sets
    WHERE workout_id = target_workout_id
  ) agg
  WHERE w.id = target_workout_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER trg_recompute_workout_totals
  AFTER INSERT OR UPDATE OR DELETE ON public.workout_sets
  FOR EACH ROW EXECUTE FUNCTION public.recompute_workout_totals();

-- =============================================================================
-- 8. PERSONAL RECORDS (PR Showcase)
-- =============================================================================

CREATE TABLE public.personal_records (
  id UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES public.exercises(id) ON DELETE CASCADE,
  best_weight_kg NUMERIC(8, 2) NOT NULL DEFAULT 0,
  best_weight_reps INTEGER NOT NULL DEFAULT 0,
  best_e1rm_kg NUMERIC(10, 2) NOT NULL DEFAULT 0,
  best_set_volume_kg NUMERIC(12, 2) NOT NULL DEFAULT 0,
  source_workout_id UUID REFERENCES public.workouts(id) ON DELETE SET NULL,
  source_set_id UUID REFERENCES public.workout_sets(id) ON DELETE SET NULL,
  achieved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, exercise_id)
);

CREATE INDEX idx_personal_records_user ON public.personal_records (user_id, achieved_at DESC);

-- =============================================================================
-- 9. GPS TRACK POINTS (Cardio Engine + Privacy Zone Masking)
-- =============================================================================

CREATE TABLE public.gps_track_points (
  id BIGSERIAL PRIMARY KEY,
  workout_id UUID NOT NULL REFERENCES public.workouts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL CHECK (seq >= 0),
  recorded_at TIMESTAMPTZ NOT NULL,
  lat DOUBLE PRECISION NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng DOUBLE PRECISION NOT NULL CHECK (lng BETWEEN -180 AND 180),
  altitude_m REAL,
  speed_mps REAL CHECK (speed_mps >= 0),
  heart_rate_bpm SMALLINT CHECK (heart_rate_bpm BETWEEN 30 AND 250),
  -- TRUE when inside user's start/end GPS privacy radius (hidden from non-owners via RLS)
  is_privacy_masked BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (workout_id, seq)
);

CREATE INDEX idx_gps_track_points_workout_public ON public.gps_track_points (workout_id, seq)
  WHERE is_privacy_masked = FALSE;
CREATE INDEX idx_gps_track_points_workout_all ON public.gps_track_points (workout_id, seq);

-- =============================================================================
-- 10. KUDOS (One-Tap Likes)
-- =============================================================================

CREATE TABLE public.kudos (
  workout_id UUID NOT NULL REFERENCES public.workouts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (workout_id, user_id)
);

CREATE INDEX idx_kudos_workout ON public.kudos (workout_id, created_at DESC);
CREATE INDEX idx_kudos_user ON public.kudos (user_id);

CREATE OR REPLACE FUNCTION public.update_kudos_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.workouts SET kudos_count = kudos_count + 1 WHERE id = NEW.workout_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.workouts SET kudos_count = GREATEST(0, kudos_count - 1) WHERE id = OLD.workout_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_kudos_count
  AFTER INSERT OR DELETE ON public.kudos
  FOR EACH ROW EXECUTE FUNCTION public.update_kudos_count();

-- =============================================================================
-- 11. COMMENTS (Threaded Replies)
-- =============================================================================

CREATE TABLE public.comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_id UUID NOT NULL REFERENCES public.workouts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_comment_id UUID REFERENCES public.comments(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (char_length(trim(body)) BETWEEN 1 AND 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_comments_workout_thread ON public.comments (workout_id, parent_comment_id, created_at ASC);
CREATE INDEX idx_comments_parent ON public.comments (parent_comment_id) WHERE parent_comment_id IS NOT NULL;

CREATE TRIGGER trg_comments_updated_at
  BEFORE UPDATE ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.update_comments_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.workouts SET comments_count = comments_count + 1 WHERE id = NEW.workout_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.workouts SET comments_count = GREATEST(0, comments_count - 1) WHERE id = OLD.workout_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_comments_count
  AFTER INSERT OR DELETE ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.update_comments_count();

-- =============================================================================
-- 12. CHALLENGES & CHALLENGE PARTICIPANTS (Trophy Case + Leaderboards)
-- =============================================================================

CREATE TABLE public.challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID REFERENCES public.clubs(id) ON DELETE SET NULL,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 100),
  description TEXT DEFAULT '' CHECK (char_length(description) <= 500),
  badge_icon TEXT DEFAULT 'trophy',
  badge_color TEXT DEFAULT '#FF5C1A',
  metric public.challenge_metric NOT NULL,
  target_value NUMERIC(14, 2) NOT NULL CHECK (target_value > 0),
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_challenge_dates CHECK (ends_at > starts_at)
);

CREATE INDEX idx_challenges_active ON public.challenges (starts_at, ends_at);
CREATE INDEX idx_challenges_club ON public.challenges (club_id) WHERE club_id IS NOT NULL;

CREATE TABLE public.challenge_participants (
  challenge_id UUID NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  current_value NUMERIC(14, 2) NOT NULL DEFAULT 0,
  progress_pct NUMERIC(5, 2) NOT NULL DEFAULT 0,
  completed_at TIMESTAMPTZ,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (challenge_id, user_id)
);

CREATE INDEX idx_challenge_participants_leaderboard
  ON public.challenge_participants (challenge_id, current_value DESC);
CREATE INDEX idx_challenge_participants_user_trophies
  ON public.challenge_participants (user_id, completed_at DESC)
  WHERE completed_at IS NOT NULL;

-- =============================================================================
-- 13. BODY METRICS (Strictly Private)
-- =============================================================================

CREATE TABLE public.body_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  body_weight_kg NUMERIC(6, 2) CHECK (body_weight_kg BETWEEN 20 AND 400),
  body_fat_pct NUMERIC(4, 1) CHECK (body_fat_pct BETWEEN 2 AND 70),
  waist_cm NUMERIC(5, 1),
  chest_cm NUMERIC(5, 1),
  arm_cm NUMERIC(5, 1),
  notes TEXT CHECK (char_length(notes) <= 300),
  -- Private Supabase Storage object path (bucket: progress-photos)
  progress_photo_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_body_metrics_user_date ON public.body_metrics (user_id, recorded_at DESC);

-- =============================================================================
-- 14. ANALYTICS & LEADERBOARD VIEWS
-- =============================================================================

-- Real-time challenge leaderboard view
CREATE OR REPLACE VIEW public.challenge_leaderboard
WITH (security_invoker = true) AS
SELECT
  cp.challenge_id,
  cp.user_id,
  p.username,
  p.display_name,
  p.avatar_url,
  cp.current_value,
  cp.progress_pct,
  cp.completed_at,
  RANK() OVER (PARTITION BY cp.challenge_id ORDER BY cp.current_value DESC, cp.joined_at ASC) AS rank
FROM public.challenge_participants cp
JOIN public.profiles p ON p.id = cp.user_id;

-- Weekly sets per primary muscle group (for Muscle Recovery / Split Distribution)
CREATE OR REPLACE VIEW public.user_weekly_muscle_sets
WITH (security_invoker = true) AS
SELECT
  ws.user_id,
  DATE_TRUNC('week', ws.completed_at) AS week_start,
  e.primary_muscle,
  COUNT(*) AS working_sets,
  SUM(ws.set_volume_kg) AS total_volume_kg
FROM public.workout_sets ws
JOIN public.exercises e ON e.id = ws.exercise_id
WHERE ws.is_completed = TRUE
  AND ws.set_type <> 'warmup'
GROUP BY ws.user_id, DATE_TRUNC('week', ws.completed_at), e.primary_muscle;
