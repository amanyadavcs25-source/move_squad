'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Dumbbell, Flame, Plus, BookOpen } from 'lucide-react';
import { useAppStore } from '@/lib/store/useAppStore';
import { WorkoutCard } from './WorkoutCard';
import { CommentsDrawer } from './CommentsDrawer';
import { ShareCardModal } from './ShareCardModal';
import { WeeklyGoalCard } from './WeeklyGoalCard';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/utils/cn';
import type { Workout } from '@/types/database';

export function FeedView() {
  const [tab, setTab] = useState<'following' | 'all'>('all');
  const [sportFilter, setSportFilter] = useState<'all' | 'strength' | 'cardio'>('all');
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string | null>(null);
  const [shareWorkoutId, setShareWorkoutId] = useState<string | null>(null);

  const workouts = useAppStore((s) => s.workouts);
  const follows = useAppStore((s) => s.follows);
  const currentUserId = useAppStore((s) => s.currentUserId);
  const activeWorkout = useAppStore((s) => s.activeWorkout);
  const profile = useAppStore((s) => s.getCurrentProfile());

  const followingIds = useMemo(
    () => new Set([currentUserId, ...(follows[currentUserId] ?? [])]),
    [follows, currentUserId]
  );

  const visibleWorkouts = useMemo(() => {
    const sorted = [...workouts].sort(
      (a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime()
    );
    return sorted.filter((w) => {
      // Respect privacy controls on feed visibility
      if (w.visibility === 'private' && w.user_id !== currentUserId) return false;
      if (w.visibility === 'followers' && !followingIds.has(w.user_id)) return false;

      if (tab === 'following') return followingIds.has(w.user_id);
      const isCardio = w.workout_type === 'run' || w.workout_type === 'cycle' || w.workout_type === 'walk';
      if (sportFilter === 'strength' && isCardio) return false;
      if (sportFilter === 'cardio' && !isCardio) return false;
      return true;
    });
  }, [workouts, tab, sportFilter, currentUserId, followingIds]);

  const selectedWorkout: Workout | null =
    workouts.find((w) => w.id === selectedWorkoutId) ?? null;
  const shareWorkout: Workout | null =
    workouts.find((w) => w.id === shareWorkoutId) ?? null;

  return (
    <div className="space-y-4">
      {/* Compact Athletic Welcome + Quick Start */}
      <Card className="p-4 flex items-center justify-between gap-3 bg-gradient-to-br from-surface to-surface-elevated/80">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-accent">
            <Flame className="h-3.5 w-3.5 fill-current" />
            {profile.current_weekly_streak}-Week Streak
          </div>
          <h1 className="mt-1 text-lg font-black tracking-tight text-ink">
            {activeWorkout
              ? `Resume: ${activeWorkout.title}`
              : 'Move with purpose.'}
          </h1>
          <p className="mt-0.5 text-[11px] font-medium text-ink-muted">
            Train. Track. Connect. Evolve.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Link
              href="/record"
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-bold text-accent-foreground shadow-glow hover:bg-accent-hover transition-colors"
            >
              {activeWorkout ? <Dumbbell className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              {activeWorkout ? 'Open Active Session' : 'Start Workout'}
            </Link>
            <Link
              href="/routines"
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink-secondary hover:text-ink transition-colors"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Routines
            </Link>
          </div>
        </div>
      </Card>

      <WeeklyGoalCard />

      {/* Following / Global Segmented Toggle + Sport Filter */}
      <div className="space-y-2">
        <div className="flex items-center gap-1 rounded-xl border border-line bg-surface p-1">
          {(
            [
              { id: 'all', label: 'Explore Feed' },
              { id: 'following', label: 'Following' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={cn(
                'flex-1 rounded-lg py-2 text-xs font-bold transition-all',
                tab === item.id
                  ? 'bg-surface-elevated text-ink shadow-sm border border-line'
                  : 'text-ink-muted hover:text-ink'
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All Activities' },
              { id: 'strength', label: 'Strength' },
              { id: 'cardio', label: 'Cardio / GPS' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setSportFilter(f.id)}
              className={cn(
                'rounded-full border px-3 py-1 text-[11px] font-bold transition-colors',
                sportFilter === f.id
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-line bg-surface text-ink-muted hover:text-ink'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Feed Stream */}
      {visibleWorkouts.length === 0 ? (
        <Card className="p-10 text-center">
          <Dumbbell className="mx-auto h-8 w-8 text-ink-muted" />
          <p className="mt-3 text-sm font-bold text-ink">No sessions yet</p>
          <p className="mt-1 text-xs text-ink-muted">
            Log your first workout or follow athletes in your Profile tab.
          </p>
        </Card>
      ) : (
        <div className="space-y-3.5">
          {visibleWorkouts.map((workout) => (
            <WorkoutCard
              key={workout.id}
              workout={workout}
              onOpenComments={(wk) => setSelectedWorkoutId(wk.id)}
              onOpenShare={(wk) => setShareWorkoutId(wk.id)}
            />
          ))}
        </div>
      )}

      <CommentsDrawer
        workout={selectedWorkout}
        onClose={() => setSelectedWorkoutId(null)}
      />
      <ShareCardModal
        workout={shareWorkout}
        onClose={() => setShareWorkoutId(null)}
      />
    </div>
  );
}
