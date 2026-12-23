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

/**
 * Fetches recent visible workouts from Supabase so multi-user feeds stay fresh.
 */
export async function fetchRecentWorkoutsRemote() {
  const supabase = createClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('workouts')
    .select('*')
    .order('started_at', { ascending: false })
    .limit(40);

  if (error || !data) return [];
  return data;
}
