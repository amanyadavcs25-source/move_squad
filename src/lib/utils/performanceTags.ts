import type { Profile } from '@/types/database';

export interface PerformanceTag {
  id: string;
  label: string;
  tier: 'elite' | 'gold' | 'lime' | 'graphite';
  className: string;
}

/**
 * Dynamically computes performance-based member tags from real athlete metrics.
 */
export function computePerformanceTags(
  profile: Pick<
    Profile,
    'total_volume_kg' | 'total_workouts' | 'current_weekly_streak' | 'total_distance_m'
  >,
  prCount = 0
): PerformanceTag[] {
  const tags: PerformanceTag[] = [];

  if (profile.total_volume_kg >= 2_000_000 || profile.total_workouts >= 300) {
    tags.push({
      id: 'elite_iron',
      label: 'Apex Lifter',
      tier: 'elite',
      className: 'bg-[#B9F36B] text-[#101114] border-[#B9F36B]',
    });
  } else if (profile.total_volume_kg >= 1_000_000) {
    tags.push({
      id: 'heavy_lifter',
      label: '1M Club',
      tier: 'lime',
      className: 'bg-accent-soft text-accent border-accent/35',
    });
  }

  if (profile.current_weekly_streak >= 20) {
    tags.push({
      id: 'iron_streak',
      label: 'Iron Streak',
      tier: 'gold',
      className: 'bg-[#F5F5F2]/12 text-[#F5F5F2] border-[#F5F5F2]/30',
    });
  } else if (profile.current_weekly_streak >= 10) {
    tags.push({
      id: 'consistent',
      label: 'Consistent',
      tier: 'lime',
      className: 'bg-accent-soft text-accent border-accent/25',
    });
  }

  if (profile.total_distance_m >= 100_000 && profile.total_workouts >= 100) {
    tags.push({
      id: 'hybrid',
      label: 'Hybrid Engine',
      tier: 'lime',
      className: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    });
  }

  if (prCount >= 4) {
    tags.push({
      id: 'pr_hunter',
      label: 'PR Hunter',
      tier: 'gold',
      className: 'bg-amber-400/15 text-amber-300 border-amber-400/30',
    });
  }

  if (tags.length === 0) {
    tags.push({
      id: 'rising',
      label: 'Rising Athlete',
      tier: 'graphite',
      className: 'bg-surface-elevated text-ink-secondary border-line',
    });
  }

  return tags;
}

/** Composite performance score used to rank members inside a club leaderboard */
export function computeClubPerformanceScore(
  profile: Pick<
    Profile,
    'total_volume_kg' | 'total_workouts' | 'current_weekly_streak' | 'total_distance_m'
  >
): number {
  const volumePts = profile.total_volume_kg / 1000;
  const workoutPts = profile.total_workouts * 12;
  const streakPts = profile.current_weekly_streak * 35;
  const cardioPts = (profile.total_distance_m / 1000) * 4;
  return Math.round(volumePts + workoutPts + streakPts + cardioPts);
}
