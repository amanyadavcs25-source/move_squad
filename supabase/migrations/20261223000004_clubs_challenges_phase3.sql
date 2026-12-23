-- =============================================================================
-- MOVE SQUAD — Phase 3 Migration: Clubs, Challenge Rollups & Notifications
-- =============================================================================

-- 1. Automatic Club Member Count Trigger
CREATE OR REPLACE FUNCTION public.maintain_club_member_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.clubs
      SET member_count = member_count + 1
      WHERE id = NEW.club_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.clubs
      SET member_count = GREATEST(0, member_count - 1)
      WHERE id = OLD.club_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_club_member_count ON public.club_members;
CREATE TRIGGER trg_club_member_count
  AFTER INSERT OR DELETE ON public.club_members
  FOR EACH ROW EXECUTE FUNCTION public.maintain_club_member_count();

-- 2. Automatic Challenge Progress Rollup on Workout Completion
CREATE OR REPLACE FUNCTION public.recompute_user_challenges(target_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  cp_row RECORD;
  new_val NUMERIC(14, 2);
  new_pct NUMERIC(5, 2);
BEGIN
  FOR cp_row IN
    SELECT
      cp.challenge_id,
      c.metric,
      c.target_value,
      c.starts_at,
      c.ends_at,
      cp.completed_at
    FROM public.challenge_participants cp
    JOIN public.challenges c ON c.id = cp.challenge_id
    WHERE cp.user_id = target_user_id
      AND c.ends_at >= NOW() - INTERVAL '1 day'
  LOOP
    SELECT
      CASE cp_row.metric
        WHEN 'total_volume_kg' THEN COALESCE(SUM(w.total_volume_kg), 0)
        WHEN 'workout_count' THEN COUNT(*)::NUMERIC
        WHEN 'distance_km' THEN ROUND(COALESCE(SUM(w.distance_meters), 0) / 1000.0, 2)
        WHEN 'total_sets' THEN COALESCE(SUM(w.total_sets), 0)
        ELSE 0
      END
    INTO new_val
    FROM public.workouts w
    WHERE w.user_id = target_user_id
      AND w.started_at BETWEEN cp_row.starts_at AND cp_row.ends_at;

    new_pct := LEAST(100.0, ROUND((new_val / NULLIF(cp_row.target_value, 0)) * 100.0, 2));

    UPDATE public.challenge_participants
    SET
      current_value = new_val,
      progress_pct = COALESCE(new_pct, 0),
      completed_at = COALESCE(
        completed_at,
        CASE WHEN new_val >= cp_row.target_value THEN NOW() ELSE NULL END
      )
    WHERE challenge_id = cp_row.challenge_id
      AND user_id = target_user_id;
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_workout_challenge_rollup()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.recompute_user_challenges(COALESCE(NEW.user_id, OLD.user_id));
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_challenges_on_workout ON public.workouts;
CREATE TRIGGER trg_sync_challenges_on_workout
  AFTER INSERT OR UPDATE OF total_volume_kg, total_sets, distance_meters ON public.workouts
  FOR EACH ROW EXECUTE FUNCTION public.trg_workout_challenge_rollup();

-- 3. In-App & Push Notifications Table
CREATE TYPE public.notification_type AS ENUM (
  'kudos',
  'comment',
  'reply',
  'follow',
  'trophy',
  'club_invite'
);

CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  type public.notification_type NOT NULL,
  title TEXT NOT NULL CHECK (char_length(title) <= 120),
  body TEXT DEFAULT '' CHECK (char_length(body) <= 280),
  target_url TEXT DEFAULT '/',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_unread
  ON public.notifications (user_id, created_at DESC)
  WHERE is_read = FALSE;
CREATE INDEX idx_notifications_user_all
  ON public.notifications (user_id, created_at DESC);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read only their own notifications"
  ON public.notifications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update only their own notifications"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Authenticated users can insert notifications for actors"
  ON public.notifications FOR INSERT
  WITH CHECK (auth.uid() = actor_id OR auth.uid() = user_id);
