import { createClient } from '@/lib/supabase/client';
import type { Challenge, Club } from '@/types/database';

export async function fetchChallengeLeaderboardRemote(challengeId: string) {
  const supabase = createClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from('challenge_leaderboard')
    .select('*')
    .eq('challenge_id', challengeId)
    .order('rank', { ascending: true })
    .limit(50);

  return data ?? [];
}

export async function createClubRemote(
  club: Club,
  ownerId: string
): Promise<{ ok: boolean; error?: string }> {
  const supabase = createClient();
  if (!supabase) return { ok: true };

  const { error } = await supabase.from('clubs').insert({
    id: club.id,
    name: club.name,
    slug: club.slug,
    description: club.description,
    primary_sport: club.primary_sport,
    location: club.location,
    is_private: club.is_private ?? false,
    created_by: ownerId,
  });

  if (error) return { ok: false, error: error.message };

  await supabase.from('club_members').insert({
    club_id: club.id,
    user_id: ownerId,
    role: 'owner',
  });

  return { ok: true };
}

export async function createChallengeRemote(
  challenge: Challenge,
  creatorId: string
): Promise<{ ok: boolean; error?: string }> {
  const supabase = createClient();
  if (!supabase) return { ok: true };

  const { error } = await supabase.from('challenges').insert({
    id: challenge.id,
    title: challenge.title,
    description: challenge.description,
    badge_color: challenge.badge_color,
    metric: challenge.metric,
    target_value: challenge.target_value,
    starts_at: new Date().toISOString(),
    ends_at: challenge.ends_at,
    created_by: creatorId,
  });

  return { ok: !error, error: error?.message };
}
