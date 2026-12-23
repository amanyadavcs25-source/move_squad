import { createClient } from '@/lib/supabase/client';
import type { Profile } from '@/types/database';

export async function updateProfileRemote(
  userId: string,
  patch: Partial<
    Pick<
      Profile,
      | 'display_name'
      | 'bio'
      | 'location'
      | 'primary_focus'
      | 'preferred_unit'
      | 'default_visibility'
      | 'default_rest_seconds'
      | 'gps_privacy_enabled'
      | 'gps_privacy_radius_m'
    >
  >
): Promise<{ ok: boolean; error?: string }> {
  const supabase = createClient();
  if (!supabase) return { ok: true };

  const { error } = await supabase
    .from('profiles')
    .update(patch)
    .eq('id', userId);
  return { ok: !error, error: error?.message };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function toggleFollowRemote(
  followerId: string,
  followingId: string,
  shouldFollow: boolean
): Promise<{ ok: boolean; error?: string }> {
  const supabase = createClient();
  // Keep seeded/demo non-UUID profiles local-only so Postgres UUID validation never rolls back follows
  if (!supabase || !UUID_RE.test(followerId) || !UUID_RE.test(followingId)) {
    return { ok: true };
  }

  if (shouldFollow) {
    const { error } = await supabase
      .from('follows')
      .insert({ follower_id: followerId, following_id: followingId });
    return { ok: !error, error: error?.message };
  }

  const { error } = await supabase
    .from('follows')
    .delete()
    .eq('follower_id', followerId)
    .eq('following_id', followingId);
  return { ok: !error, error: error?.message };
}

export async function searchAthletesRemote(query: string) {
  const supabase = createClient();
  if (!supabase || !query.trim()) return [];

  const q = query.trim();
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .or(`username.ilike.%${q}%,display_name.ilike.%${q}%`)
    .limit(20);

  return data ?? [];
}
