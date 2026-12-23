import { createClient } from '@/lib/supabase/client';

export async function toggleFollowRemote(
  followerId: string,
  followingId: string,
  shouldFollow: boolean
): Promise<{ ok: boolean; error?: string }> {
  const supabase = createClient();
  if (!supabase) return { ok: true };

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
