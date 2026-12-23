-- =============================================================================
-- MOVE SQUAD — Row-Level Security (RLS) Policies & Authorization Helpers
-- =============================================================================

-- Enable RLS on every application table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clubs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routine_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.personal_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gps_track_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kudos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.body_metrics ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- AUTHORIZATION HELPER (SECURITY DEFINER avoids recursive RLS evaluation)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.can_view_workout(target_workout_id UUID, viewer_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.workouts w
    WHERE w.id = target_workout_id
      AND (
        w.visibility = 'public'
        OR w.user_id = viewer_id
        OR (
          w.visibility = 'followers'
          AND viewer_id IS NOT NULL
          AND EXISTS (
            SELECT 1
            FROM public.follows f
            WHERE f.follower_id = viewer_id
              AND f.following_id = w.user_id
          )
        )
      )
  );
$$;

-- =============================================================================
-- PROFILES
-- =============================================================================

CREATE POLICY "Profiles are readable by everyone"
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- =============================================================================
-- FOLLOWS
-- =============================================================================

CREATE POLICY "Follow relationships are readable by everyone"
  ON public.follows FOR SELECT
  USING (true);

CREATE POLICY "Users can follow others as themselves"
  ON public.follows FOR INSERT
  WITH CHECK (auth.uid() = follower_id);

CREATE POLICY "Users can unfollow their own follows"
  ON public.follows FOR DELETE
  USING (auth.uid() = follower_id);

-- =============================================================================
-- CLUBS & CLUB MEMBERS
-- =============================================================================

CREATE POLICY "Public clubs are viewable by all; private by members"
  ON public.clubs FOR SELECT
  USING (
    is_private = FALSE
    OR created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.club_members cm
      WHERE cm.club_id = clubs.id AND cm.user_id = auth.uid()
    )
  );

CREATE POLICY "Authenticated users can create clubs"
  ON public.clubs FOR INSERT
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Club owners and admins can update clubs"
  ON public.clubs FOR UPDATE
  USING (
    created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.club_members cm
      WHERE cm.club_id = clubs.id
        AND cm.user_id = auth.uid()
        AND cm.role IN ('owner', 'admin')
    )
  );

CREATE POLICY "Club members readable for visible clubs"
  ON public.club_members FOR SELECT
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.clubs c
      WHERE c.id = club_members.club_id AND c.is_private = FALSE
    )
  );

CREATE POLICY "Users can join public clubs"
  ON public.club_members FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.clubs c
      WHERE c.id = club_members.club_id AND (c.is_private = FALSE OR c.created_by = auth.uid())
    )
  );

CREATE POLICY "Users can leave clubs"
  ON public.club_members FOR DELETE
  USING (auth.uid() = user_id);

-- =============================================================================
-- EXERCISES
-- =============================================================================

CREATE POLICY "Global exercises and own custom exercises are readable"
  ON public.exercises FOR SELECT
  USING (is_custom = FALSE OR created_by = auth.uid());

CREATE POLICY "Users can create custom exercises"
  ON public.exercises FOR INSERT
  WITH CHECK (is_custom = TRUE AND created_by = auth.uid());

CREATE POLICY "Users can update their own custom exercises"
  ON public.exercises FOR UPDATE
  USING (is_custom = TRUE AND created_by = auth.uid())
  WITH CHECK (is_custom = TRUE AND created_by = auth.uid());

CREATE POLICY "Users can delete their own custom exercises"
  ON public.exercises FOR DELETE
  USING (is_custom = TRUE AND created_by = auth.uid());

-- =============================================================================
-- ROUTINES & ROUTINE EXERCISES
-- =============================================================================

CREATE POLICY "Routines visible according to visibility setting"
  ON public.routines FOR SELECT
  USING (
    visibility = 'public'
    OR user_id = auth.uid()
    OR (
      visibility = 'followers'
      AND EXISTS (
        SELECT 1 FROM public.follows f
        WHERE f.follower_id = auth.uid() AND f.following_id = routines.user_id
      )
    )
  );

CREATE POLICY "Users can manage their own routines"
  ON public.routines FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Routine exercises inherit routine visibility"
  ON public.routine_exercises FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.routines r
      WHERE r.id = routine_exercises.routine_id
        AND (
          r.visibility = 'public'
          OR r.user_id = auth.uid()
          OR (
            r.visibility = 'followers'
            AND EXISTS (
              SELECT 1 FROM public.follows f
              WHERE f.follower_id = auth.uid() AND f.following_id = r.user_id
            )
          )
        )
    )
  );

CREATE POLICY "Users can manage exercises inside their own routines"
  ON public.routine_exercises FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.routines r
      WHERE r.id = routine_exercises.routine_id AND r.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.routines r
      WHERE r.id = routine_exercises.routine_id AND r.user_id = auth.uid()
    )
  );

-- =============================================================================
-- WORKOUTS
-- =============================================================================

CREATE POLICY "Workouts readable per privacy setting"
  ON public.workouts FOR SELECT
  USING (
    visibility = 'public'
    OR user_id = auth.uid()
    OR (
      visibility = 'followers'
      AND EXISTS (
        SELECT 1 FROM public.follows f
        WHERE f.follower_id = auth.uid() AND f.following_id = workouts.user_id
      )
    )
  );

CREATE POLICY "Users can create their own workouts"
  ON public.workouts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own workouts"
  ON public.workouts FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own workouts"
  ON public.workouts FOR DELETE
  USING (auth.uid() = user_id);

-- =============================================================================
-- WORKOUT EXERCISES & WORKOUT SETS
-- =============================================================================

CREATE POLICY "Workout exercises inherit workout visibility"
  ON public.workout_exercises FOR SELECT
  USING (public.can_view_workout(workout_id, auth.uid()));

CREATE POLICY "Users can manage exercises in their own workouts"
  ON public.workout_exercises FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.workouts w
      WHERE w.id = workout_exercises.workout_id AND w.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workouts w
      WHERE w.id = workout_exercises.workout_id AND w.user_id = auth.uid()
    )
  );

CREATE POLICY "Workout sets inherit workout visibility"
  ON public.workout_sets FOR SELECT
  USING (public.can_view_workout(workout_id, auth.uid()));

CREATE POLICY "Users can insert their own workout sets"
  ON public.workout_sets FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own workout sets"
  ON public.workout_sets FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own workout sets"
  ON public.workout_sets FOR DELETE
  USING (auth.uid() = user_id);

-- =============================================================================
-- PERSONAL RECORDS
-- =============================================================================

CREATE POLICY "Personal records are viewable for showcase"
  ON public.personal_records FOR SELECT
  USING (true);

CREATE POLICY "Users can upsert their own personal records"
  ON public.personal_records FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- =============================================================================
-- GPS TRACK POINTS (Privacy Zone Enforced at DB Layer!)
-- =============================================================================

CREATE POLICY "Owners see full GPS track; others see only non-masked points"
  ON public.gps_track_points FOR SELECT
  USING (
    user_id = auth.uid()
    OR (
      is_privacy_masked = FALSE
      AND public.can_view_workout(workout_id, auth.uid())
    )
  );

CREATE POLICY "Users can insert their own GPS points"
  ON public.gps_track_points FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own GPS points"
  ON public.gps_track_points FOR DELETE
  USING (auth.uid() = user_id);

-- =============================================================================
-- KUDOS
-- =============================================================================

CREATE POLICY "Kudos readable on viewable workouts"
  ON public.kudos FOR SELECT
  USING (public.can_view_workout(workout_id, auth.uid()));

CREATE POLICY "Users can give kudos to viewable workouts"
  ON public.kudos FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND public.can_view_workout(workout_id, auth.uid())
  );

CREATE POLICY "Users can remove their own kudos"
  ON public.kudos FOR DELETE
  USING (auth.uid() = user_id);

-- =============================================================================
-- COMMENTS
-- =============================================================================

CREATE POLICY "Comments readable on viewable workouts"
  ON public.comments FOR SELECT
  USING (public.can_view_workout(workout_id, auth.uid()));

CREATE POLICY "Users can post comments on viewable workouts"
  ON public.comments FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND public.can_view_workout(workout_id, auth.uid())
  );

CREATE POLICY "Users can edit their own comments"
  ON public.comments FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own comments"
  ON public.comments FOR DELETE
  USING (auth.uid() = user_id);

-- =============================================================================
-- CHALLENGES & PARTICIPANTS
-- =============================================================================

CREATE POLICY "Challenges are viewable by everyone"
  ON public.challenges FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create challenges"
  ON public.challenges FOR INSERT
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Challenge participants readable by everyone"
  ON public.challenge_participants FOR SELECT
  USING (true);

CREATE POLICY "Users can join challenges"
  ON public.challenge_participants FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own challenge progress"
  ON public.challenge_participants FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave challenges"
  ON public.challenge_participants FOR DELETE
  USING (auth.uid() = user_id);

-- =============================================================================
-- BODY METRICS — STRICTLY PRIVATE (NEVER SHARED)
-- =============================================================================

CREATE POLICY "Body metrics strictly readable by owner only"
  ON public.body_metrics FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Body metrics strictly insertable by owner only"
  ON public.body_metrics FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Body metrics strictly updatable by owner only"
  ON public.body_metrics FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Body metrics strictly deletable by owner only"
  ON public.body_metrics FOR DELETE
  USING (auth.uid() = user_id);

-- =============================================================================
-- SUPABASE STORAGE BUCKET POLICIES (Reference)
-- Create buckets in Dashboard: 'avatars' (public), 'workout-photos' (public),
-- 'progress-photos' (private).
-- =============================================================================

-- Private progress photos: owner folder path = '{auth.uid()}/filename.jpg'
-- CREATE POLICY "Private progress photos owner read"
--   ON storage.objects FOR SELECT
--   USING (bucket_id = 'progress-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
--
-- CREATE POLICY "Private progress photos owner write"
--   ON storage.objects FOR INSERT
--   WITH CHECK (bucket_id = 'progress-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
--
-- CREATE POLICY "Private progress photos owner delete"
--   ON storage.objects FOR DELETE
--   USING (bucket_id = 'progress-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
