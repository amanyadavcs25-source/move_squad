import { createClient } from '@/lib/supabase/client';
import type { Profile } from '@/types/database';

/**
 * Fetches live public profiles from Supabase so real testers discover each other
 * across search, follows, clubs, and leaderboards.
 */
export async function fetchPublicProfilesRemote(): Promise<Profile[]> {
  const supabase = createClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('total_workouts', { ascending: false })
    .limit(50);

  if (error || !data) return [];
  return data as Profile[];
}

export async function fetchUserFollowsRemote(userId: string): Promise<string[]> {
  const supabase = createClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('follows')
    .select('following_id')
    .eq('follower_id', userId);

  if (error || !data) return [];
  return data.map((row: { following_id: string }) => row.following_id);
}

/**
 * Fetches recent visible workouts from Supabase so multi-user feeds stay fresh.
 */
export async function fetchRecentWorkoutsRemote(): Promise<import('@/types/database').Workout[]> {
  const supabase = createClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('workouts')
    .select(
      `
      *,
      workout_exercises (
        id,
        exercise_id,
        order_index,
        notes,
        workout_sets (*)
      )
    `
    )
    .order('started_at', { ascending: false })
    .limit(40);

  if (error || !data) return [];

  return data.map((row: Record<string, unknown>) => {
    const rawExercises = Array.isArray(row.workout_exercises) ? row.workout_exercises : [];
    const exercises = rawExercises
      .map((ex: Record<string, unknown>) => ({
        id: String(ex.id),
        exercise_id: String(ex.exercise_id),
        order_index: Number(ex.order_index ?? 0),
        notes: typeof ex.notes === 'string' ? ex.notes : undefined,
        sets: Array.isArray(ex.workout_sets)
          ? (ex.workout_sets as Record<string, unknown>[]).sort(
              (a, b) => Number(a.set_number ?? 0) - Number(b.set_number ?? 0)
            )
          : [],
      }))
      .sort((a, b) => a.order_index - b.order_index);

    return {
      id: String(row.id),
      client_id: String(row.client_id ?? row.id),
      user_id: String(row.user_id),
      routine_id: row.routine_id ? String(row.routine_id) : null,
      club_id: row.club_id ? String(row.club_id) : null,
      workout_type: (row.workout_type as import('@/types/database').Workout['workout_type']) ?? 'strength',
      title: String(row.title ?? 'Workout'),
      caption: String(row.caption ?? ''),
      visibility: (row.visibility as import('@/types/database').Workout['visibility']) ?? 'public',
      started_at: String(row.started_at),
      ended_at: row.ended_at ? String(row.ended_at) : null,
      duration_seconds: Number(row.duration_seconds ?? 0),
      total_volume_kg: Number(row.total_volume_kg ?? 0),
      total_sets: Number(row.total_sets ?? 0),
      total_reps: Number(row.total_reps ?? 0),
      pr_count: Number(row.pr_count ?? 0),
      distance_meters: Number(row.distance_meters ?? 0),
      elevation_gain_m: Number(row.elevation_gain_m ?? 0),
      avg_pace_sec_per_km:
        row.avg_pace_sec_per_km !== null && row.avg_pace_sec_per_km !== undefined
          ? Number(row.avg_pace_sec_per_km)
          : null,
      route_polyline_encoded:
        typeof row.route_polyline_encoded === 'string' ? row.route_polyline_encoded : null,
      gps_privacy_applied: Boolean(row.gps_privacy_applied),
      photo_urls: Array.isArray(row.photo_urls) ? (row.photo_urls as string[]) : [],
      kudos_count: Number(row.kudos_count ?? 0),
      comments_count: Number(row.comments_count ?? 0),
      exercises: exercises as import('@/types/database').WorkoutExercise[],
      sync_status: 'synced' as const,
    };
  });
}
