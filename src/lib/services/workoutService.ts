import { createClient } from '@/lib/supabase/client';
import type { Workout } from '@/types/database';

/**
 * Syncs a completed strength workout idempotently to Supabase PostgreSQL.
 * Safe for retries after poor gym Wi-Fi drops thanks to uq_workouts_user_client_id.
 */
export async function syncWorkoutToSupabase(workout: Workout): Promise<{
  ok: boolean;
  error?: string;
}> {
  const supabase = createClient();
  if (!supabase) return { ok: false, error: 'demo_mode' };

  const { data: sessionData } = await supabase.auth.getUser();
  const userId = sessionData.user?.id;
  if (!userId) return { ok: false, error: 'unauthenticated' };

  const { data: savedWorkout, error: workoutErr } = await supabase
    .from('workouts')
    .upsert(
      {
        user_id: userId,
        client_id: workout.client_id,
        routine_id: workout.routine_id,
        workout_type: workout.workout_type,
        title: workout.title,
        caption: workout.caption,
        visibility: workout.visibility,
        started_at: workout.started_at,
        ended_at: workout.ended_at,
        duration_seconds: workout.duration_seconds,
        distance_meters: workout.distance_meters,
        elevation_gain_m: workout.elevation_gain_m,
        avg_pace_sec_per_km: workout.avg_pace_sec_per_km,
        route_polyline_encoded: workout.route_polyline_encoded ?? null,
        gps_privacy_applied: workout.gps_privacy_applied ?? false,
        photo_urls: workout.photo_urls,
      },
      { onConflict: 'user_id,client_id' }
    )
    .select('id')
    .single();

  if (workoutErr || !savedWorkout) {
    return { ok: false, error: workoutErr?.message ?? 'Failed to save workout' };
  }

  // Insert batched GPS track points for cardio workouts (with privacy flags preserved)
  if (workout.gps_track_points && workout.gps_track_points.length > 0) {
    const gpsRows = workout.gps_track_points.map((pt) => ({
      workout_id: savedWorkout.id,
      user_id: userId,
      seq: pt.seq,
      recorded_at: pt.recorded_at,
      lat: pt.lat,
      lng: pt.lng,
      altitude_m: pt.altitude_m,
      speed_mps: pt.speed_mps,
      heart_rate_bpm: pt.heart_rate_bpm ?? null,
      is_privacy_masked: pt.is_privacy_masked,
    }));

    const { error: gpsErr } = await supabase
      .from('gps_track_points')
      .upsert(gpsRows, { onConflict: 'workout_id,seq' });
    if (gpsErr) {
      return { ok: false, error: gpsErr.message };
    }
  }

  for (const exercise of workout.exercises) {
    const { data: savedExercise, error: exErr } = await supabase
      .from('workout_exercises')
      .insert({
        workout_id: savedWorkout.id,
        exercise_id: exercise.exercise_id,
        order_index: exercise.order_index,
        notes: exercise.notes ?? null,
      })
      .select('id')
      .single();

    if (exErr || !savedExercise) {
      return { ok: false, error: exErr?.message ?? 'Failed to save exercise' };
    }

    const setRows = exercise.sets.map((s) => ({
      workout_exercise_id: savedExercise.id,
      workout_id: savedWorkout.id,
      user_id: userId,
      exercise_id: exercise.exercise_id,
      set_number: s.set_number,
      set_type: s.set_type,
      weight_kg: s.weight_kg,
      reps: s.reps,
      rpe: s.rpe,
      rir: s.rir,
      is_completed: s.is_completed,
      is_pr_weight: s.is_pr_weight,
      is_pr_1rm: s.is_pr_1rm,
      is_pr_volume: s.is_pr_volume,
      completed_at: s.completed_at ?? new Date().toISOString(),
    }));

    const { error: setsErr } = await supabase.from('workout_sets').insert(setRows);
    if (setsErr) {
      return { ok: false, error: setsErr.message };
    }
  }

  return { ok: true };
}

export async function deleteWorkoutRemote(
  clientId: string
): Promise<{ ok: boolean; error?: string }> {
  const supabase = createClient();
  if (!supabase) return { ok: true };

  const { data: sessionData } = await supabase.auth.getUser();
  const userId = sessionData.user?.id;
  if (!userId) return { ok: false, error: 'unauthenticated' };

  const { error } = await supabase
    .from('workouts')
    .delete()
    .eq('user_id', userId)
    .eq('client_id', clientId);
  return { ok: !error, error: error?.message };
}
