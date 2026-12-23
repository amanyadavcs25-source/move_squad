import { createClient } from '@/lib/supabase/client';
import type { Comment } from '@/types/database';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function toggleKudosRemote(
  workoutId: string,
  userId: string,
  shouldLike: boolean
): Promise<{ ok: boolean; error?: string }> {
  const supabase = createClient();
  if (!supabase || !UUID_RE.test(workoutId) || !UUID_RE.test(userId)) {
    return { ok: true };
  }

  if (shouldLike) {
    const { error } = await supabase
      .from('kudos')
      .insert({ workout_id: workoutId, user_id: userId });
    return { ok: !error, error: error?.message };
  }

  const { error } = await supabase
    .from('kudos')
    .delete()
    .eq('workout_id', workoutId)
    .eq('user_id', userId);
  return { ok: !error, error: error?.message };
}

export async function postCommentRemote(
  comment: Omit<Comment, 'created_at'>
): Promise<{ ok: boolean; error?: string }> {
  const supabase = createClient();
  if (!supabase || !UUID_RE.test(comment.workout_id) || !UUID_RE.test(comment.user_id)) {
    return { ok: true };
  }

  const { error } = await supabase.from('comments').insert({
    id: comment.id,
    workout_id: comment.workout_id,
    user_id: comment.user_id,
    parent_comment_id: comment.parent_comment_id,
    body: comment.body,
  });

  return { ok: !error, error: error?.message };
}
