-- =============================================================================
-- MOVE SQUAD — Phase 2 Migration: Cardio & GPS Privacy Helpers
-- =============================================================================

-- Function to safely update a cardio workout's privacy-masked GPS zone flag
-- and batch-insert points in order. Runs as the authenticated owner (RLS enforced).
CREATE OR REPLACE FUNCTION public.mark_gps_privacy_zone(
  target_workout_id UUID,
  radius_meters INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  owner_id UUID;
  start_lat DOUBLE PRECISION;
  start_lng DOUBLE PRECISION;
  end_lat DOUBLE PRECISION;
  end_lng DOUBLE PRECISION;
  masked_count INTEGER := 0;
BEGIN
  SELECT user_id INTO owner_id
  FROM public.workouts
  WHERE id = target_workout_id;

  IF owner_id IS NULL OR owner_id <> auth.uid() THEN
    RAISE EXCEPTION 'Unauthorized: only the workout owner may update GPS privacy masks';
  END IF;

  IF radius_meters <= 0 THEN
    UPDATE public.gps_track_points
      SET is_privacy_masked = FALSE
      WHERE workout_id = target_workout_id;
    UPDATE public.workouts
      SET gps_privacy_applied = FALSE
      WHERE id = target_workout_id;
    RETURN 0;
  END IF;

  SELECT lat, lng INTO start_lat, start_lng
  FROM public.gps_track_points
  WHERE workout_id = target_workout_id
  ORDER BY seq ASC
  LIMIT 1;

  SELECT lat, lng INTO end_lat, end_lng
  FROM public.gps_track_points
  WHERE workout_id = target_workout_id
  ORDER BY seq DESC
  LIMIT 1;

  IF start_lat IS NULL THEN
    RETURN 0;
  END IF;

  -- Haversine spherical distance check inside PostgreSQL (no PostGIS dependency required)
  UPDATE public.gps_track_points p
  SET is_privacy_masked = (
    (6371000 * 2 * ASIN(SQRT(
      POWER(SIN(RADIANS(p.lat - start_lat) / 2), 2) +
      COS(RADIANS(start_lat)) * COS(RADIANS(p.lat)) *
      POWER(SIN(RADIANS(p.lng - start_lng) / 2), 2)
    ))) <= radius_meters
    OR
    (6371000 * 2 * ASIN(SQRT(
      POWER(SIN(RADIANS(p.lat - end_lat) / 2), 2) +
      COS(RADIANS(end_lat)) * COS(RADIANS(p.lat)) *
      POWER(SIN(RADIANS(p.lng - end_lng) / 2), 2)
    ))) <= radius_meters
  )
  WHERE p.workout_id = target_workout_id;

  GET DIAGNOSTICS masked_count = ROW_COUNT;

  UPDATE public.workouts
  SET gps_privacy_applied = TRUE
  WHERE id = target_workout_id;

  RETURN masked_count;
END;
$$;
