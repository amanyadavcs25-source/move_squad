import { createClient } from '@/lib/supabase/client';
import type { Exercise } from '@/types/database';

export async function createCustomExerciseRemote(
  exercise: Exercise
): Promise<{ ok: boolean; error?: string }> {
  const supabase = createClient();
  if (!supabase) return { ok: true };

  const { error } = await supabase.from('exercises').insert({
    id: exercise.id,
    name: exercise.name,
    primary_muscle: exercise.primary_muscle,
    secondary_muscles: exercise.secondary_muscles,
    equipment: exercise.equipment,
    movement_pattern: exercise.movement_pattern,
    instructions: exercise.instructions,
    is_compound: exercise.is_compound,
    is_custom: true,
    created_by: exercise.created_by,
  });

  return { ok: !error, error: error?.message };
}
