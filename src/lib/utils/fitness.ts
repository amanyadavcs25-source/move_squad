import type {
  PersonalRecord,
  SetType,
  UnitSystem,
  WorkoutSet,
} from '@/types/database';

const KG_TO_LBS = 2.2046226218;

export function kgToDisplay(kg: number, unit: UnitSystem): number {
  if (unit === 'imperial') {
    return Math.round(kg * KG_TO_LBS * 2) / 2; // round to nearest 0.5 lb
  }
  return Math.round(kg * 10) / 10;
}

export function displayToKg(value: number, unit: UnitSystem): number {
  if (unit === 'imperial') {
    return Math.round((value / KG_TO_LBS) * 100) / 100;
  }
  return Math.round(value * 100) / 100;
}

export function unitLabel(unit: UnitSystem): 'kg' | 'lbs' {
  return unit === 'imperial' ? 'lbs' : 'kg';
}

/** Epley formula: 1RM = weight * (1 + reps / 30) */
export function calculateEpley1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 100) / 100;
  return Math.round(weightKg * (1 + reps / 30) * 100) / 100;
}

export function calculateSetVolume(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  return Math.round(weightKg * reps * 100) / 100;
}

export interface PRDetectionResult {
  is_pr_weight: boolean;
  is_pr_1rm: boolean;
  is_pr_volume: boolean;
  hasAnyPR: boolean;
}

export function detectSetPR(
  weightKg: number,
  reps: number,
  setType: SetType,
  existingPR?: PersonalRecord
): PRDetectionResult {
  if (setType === 'warmup' || weightKg <= 0 || reps <= 0) {
    return {
      is_pr_weight: false,
      is_pr_1rm: false,
      is_pr_volume: false,
      hasAnyPR: false,
    };
  }

  // First recorded lift establishes baseline without falsely firing PR badges on brand-new entries unless existingPR exists
  if (!existingPR) {
    return {
      is_pr_weight: false,
      is_pr_1rm: false,
      is_pr_volume: false,
      hasAnyPR: false,
    };
  }

  const e1rm = calculateEpley1RM(weightKg, reps);
  const volume = calculateSetVolume(weightKg, reps);

  const is_pr_weight = weightKg > existingPR.best_weight_kg;
  const is_pr_1rm = e1rm > existingPR.best_e1rm_kg + 0.25;
  const is_pr_volume = volume > existingPR.best_set_volume_kg + 0.5;

  return {
    is_pr_weight,
    is_pr_1rm,
    is_pr_volume,
    hasAnyPR: is_pr_weight || is_pr_1rm || is_pr_volume,
  };
}

export function summarizeWorkoutTotals(
  exerciseSets: WorkoutSet[]
): {
  total_volume_kg: number;
  total_sets: number;
  total_reps: number;
  pr_count: number;
} {
  let total_volume_kg = 0;
  let total_sets = 0;
  let total_reps = 0;
  let pr_count = 0;

  for (const s of exerciseSets) {
    if (!s.is_completed) continue;
    if (s.set_type !== 'warmup') {
      total_sets += 1;
      total_reps += s.reps;
      total_volume_kg += calculateSetVolume(s.weight_kg, s.reps);
    }
    if (s.is_pr_weight || s.is_pr_1rm || s.is_pr_volume) {
      pr_count += 1;
    }
  }

  return {
    total_volume_kg: Math.round(total_volume_kg * 10) / 10,
    total_sets,
    total_reps,
    pr_count,
  };
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export const MUSCLE_LABELS: Record<string, string> = {
  chest: 'Chest',
  back: 'Back',
  shoulders: 'Shoulders',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Forearms',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  glutes: 'Glutes',
  calves: 'Calves',
  core: 'Core',
  full_body: 'Full Body',
  cardio: 'Cardio',
};

export const EQUIPMENT_LABELS: Record<string, string> = {
  barbell: 'Barbell',
  dumbbell: 'Dumbbell',
  machine: 'Machine',
  cable: 'Cable',
  bodyweight: 'Bodyweight',
  kettlebell: 'Kettlebell',
  ez_bar: 'EZ-Bar',
  smith_machine: 'Smith Machine',
  band: 'Band',
  cardio_machine: 'Cardio Machine',
  other: 'Other',
};

export const SET_TYPE_META: Record<
  SetType,
  { short: string; label: string; className: string }
> = {
  warmup: {
    short: 'W',
    label: 'Warm-up',
    className: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
  },
  working: {
    short: '',
    label: 'Working',
    className: 'bg-surface-elevated text-ink border-line',
  },
  drop: {
    short: 'D',
    label: 'Drop Set',
    className: 'bg-violet-500/15 text-violet-400 border-violet-500/30',
  },
  failure: {
    short: 'F',
    label: 'Failure',
    className: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  },
};
