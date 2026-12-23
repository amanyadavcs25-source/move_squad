'use client';

import { useState } from 'react';
import {
  Flame,
  MessageSquare,
  Share2,
  Trophy,
  Clock,
  Layers,
  Globe,
  Users,
  Lock,
  Check,
  CloudOff,
  Navigation,
  Mountain,
  Gauge,
  Trash2,
} from 'lucide-react';
import type { Workout } from '@/types/database';
import { useAppStore } from '@/lib/store/useAppStore';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { RouteMapCanvas } from '@/components/cardio/RouteMapCanvas';
import {
  formatDuration,
  formatRelativeTime,
  formatVolume,
  formatWeight,
} from '@/lib/utils/format';
import { formatDistance, formatElevation, formatPace } from '@/lib/utils/geo';
import { cn } from '@/lib/utils/cn';

const VISIBILITY_META = {
  public: { icon: Globe, label: 'Public' },
  followers: { icon: Users, label: 'Followers' },
  private: { icon: Lock, label: 'Private' },
};

export function WorkoutCard({
  workout,
  onOpenComments,
  onOpenShare,
}: {
  workout: Workout;
  onOpenComments: (workout: Workout) => void;
  onOpenShare?: (workout: Workout) => void;
}) {
  const [copied, setCopied] = useState(false);

  const profiles = useAppStore((s) => s.profiles);
  const exercises = useAppStore((s) => s.exercises);
  const likedWorkoutIds = useAppStore((s) => s.likedWorkoutIds);
  const toggleKudos = useAppStore((s) => s.toggleKudos);
  const deleteWorkout = useAppStore((s) => s.deleteWorkout);
  const openPublicProfile = useAppStore((s) => s.openPublicProfile);
  const currentProfile = useAppStore((s) => s.getCurrentProfile());

  const author = profiles.find((p) => p.id === workout.user_id) ?? {
    display_name: 'VYRO Athlete',
    username: 'athlete',
    avatar_url: null,
  };
  const isLiked = likedWorkoutIds.includes(workout.id);
  const unit = currentProfile.preferred_unit;
  const VisIcon = VISIBILITY_META[workout.visibility].icon;
  const isCardio = workout.workout_type === 'run' || workout.workout_type === 'cycle' || workout.workout_type === 'walk';
  const isOwner = workout.user_id === currentProfile.id;

  // Build top lift highlights (heaviest completed set per exercise)
  const liftSummaries = workout.exercises.slice(0, 4).map((we) => {
    const ex = exercises.find((e) => e.id === we.exercise_id);
    const workingSets = we.sets.filter((s) => s.is_completed && s.set_type !== 'warmup');
    const setsToCheck = workingSets.length > 0 ? workingSets : we.sets.filter((s) => s.is_completed);
    const topSet = setsToCheck.reduce(
      (best, s) => (s.estimated_1rm_kg > (best?.estimated_1rm_kg ?? -1) ? s : best),
      setsToCheck[0]
    );
    const hasPR = we.sets.some(
      (s) => s.is_pr_weight || s.is_pr_1rm || s.is_pr_volume
    );
    return {
      id: we.id,
      name: ex?.name ?? 'Exercise',
      setCount: setsToCheck.length,
      topSet,
      hasPR,
    };
  });

  const handleShare = async () => {
    const shareText = isCardio
      ? `${author.display_name} — ${workout.title} (${formatDistance(
          workout.distance_meters,
          unit
        )}, ${formatPace(workout.avg_pace_sec_per_km, unit)}) on VYRO`
      : `${author.display_name} — ${workout.title} (${formatVolume(
          workout.total_volume_kg,
          unit
        )}, ${workout.total_sets} sets) on VYRO`;
    try {
      if (navigator.share) {
        await navigator.share({ title: workout.title, text: shareText });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // User canceled share dialog
    }
  };

  return (
    <Card className="p-4 transition-colors hover:border-ink-muted/35">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => openPublicProfile(workout.user_id)}
          className="flex items-center gap-3 min-w-0 text-left hover:opacity-85 transition-opacity"
        >
          <Avatar name={author.display_name} src={author.avatar_url} size="md" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-sm font-bold text-ink">
                {author.display_name}
              </p>
              <span className="text-xs text-ink-muted truncate">
                @{author.username}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-ink-muted mt-0.5">
              <span>{formatRelativeTime(workout.started_at)}</span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <VisIcon className="h-3 w-3" />
                {VISIBILITY_META[workout.visibility].label}
              </span>
              {workout.sync_status === 'pending' && (
                <>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 text-amber-400">
                    <CloudOff className="h-3 w-3" />
                    Queued
                  </span>
                </>
              )}
            </div>
          </div>
        </button>

        {workout.pr_count > 0 && (
          <Badge variant="pr" className="shrink-0 py-1 px-2.5">
            <Trophy className="h-3 w-3" />
            {workout.pr_count} {workout.pr_count === 1 ? 'PR' : 'PRs'}
          </Badge>
        )}
      </div>

      {/* Title & Caption */}
      <div className="mt-3">
        <h3 className="text-[17px] font-extrabold tracking-tight text-ink leading-snug">
          {workout.title}
        </h3>
        {workout.caption && (
          <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
            {workout.caption}
          </p>
        )}
      </div>

      {/* Key Metric Strip — Dual Engine (Cardio vs Strength) */}
      {isCardio ? (
        <div className="mt-3.5 space-y-3">
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-line bg-surface-elevated/55 p-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted flex items-center gap-1">
                <Navigation className="h-3 w-3" />
                Distance
              </p>
              <p className="mt-0.5 text-base font-extrabold tabular-nums text-ink">
                {formatDistance(workout.distance_meters, unit)}
              </p>
            </div>
            <div className="border-l border-line pl-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted flex items-center gap-1">
                <Gauge className="h-3 w-3" />
                Avg Pace
              </p>
              <p className="mt-0.5 text-base font-extrabold tabular-nums text-accent">
                {formatPace(workout.avg_pace_sec_per_km, unit)}
              </p>
            </div>
            <div className="border-l border-line pl-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted flex items-center gap-1">
                <Mountain className="h-3 w-3" />
                Elev Gain
              </p>
              <p className="mt-0.5 text-base font-extrabold tabular-nums text-ink">
                {formatElevation(workout.elevation_gain_m, unit)}
              </p>
            </div>
          </div>

          {workout.gps_track_points && workout.gps_track_points.length >= 2 && (
            <RouteMapCanvas
              title={workout.title}
              points={workout.gps_track_points}
              splits={workout.splits}
              unit={unit}
              isOwner={isOwner}
              privacyApplied={workout.gps_privacy_applied}
              compact
            />
          )}
        </div>
      ) : (
        <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-xl border border-line bg-surface-elevated/55 p-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted flex items-center gap-1">
              <Layers className="h-3 w-3" />
              Volume
            </p>
            <p className="mt-0.5 text-base font-extrabold tabular-nums text-ink">
              {formatVolume(workout.total_volume_kg, unit)}
            </p>
          </div>
          <div className="border-l border-line pl-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
              Sets
            </p>
            <p className="mt-0.5 text-base font-extrabold tabular-nums text-ink">
              {workout.total_sets}
              <span className="ml-1 text-xs font-medium text-ink-muted">
                ({workout.total_reps} reps)
              </span>
            </p>
          </div>
          <div className="border-l border-line pl-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted flex items-center gap-1">
              <Clock className="h-3 w-3" />
              Time
            </p>
            <p className="mt-0.5 text-base font-extrabold tabular-nums text-ink">
              {formatDuration(workout.duration_seconds)}
            </p>
          </div>
        </div>
      )}

      {/* Exercise Highlights (Strength) */}
      {!isCardio && liftSummaries.length > 0 && (
        <div className="mt-3 space-y-1.5">
          {liftSummaries.map((lift) => (
            <div
              key={lift.id}
              className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs bg-canvas/55 border border-line/70"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-[11px] font-bold text-ink-muted w-6 shrink-0">
                  {lift.setCount}×
                </span>
                <span className="truncate font-semibold text-ink">
                  {lift.name}
                </span>
                {lift.hasPR && (
                  <Trophy className="h-3 w-3 text-pr shrink-0" />
                )}
              </div>
              {lift.topSet && (
                <span className="font-mono text-[11px] font-semibold text-ink-secondary tabular-nums shrink-0">
                  {formatWeight(lift.topSet.weight_kg, unit)} × {lift.topSet.reps}
                  {lift.topSet.rpe ? (
                    <span className="text-ink-muted"> @{lift.topSet.rpe}</span>
                  ) : null}
                </span>
              )}
            </div>
          ))}
          {workout.exercises.length > 4 && (
            <p className="px-2.5 text-[11px] font-medium text-ink-muted">
              +{workout.exercises.length - 4} more exercise(s)
            </p>
          )}
        </div>
      )}

      {/* Action Bar: Optimistic Kudos, Comments, Share */}
      <div className="mt-3.5 flex items-center justify-between border-t border-line pt-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => toggleKudos(workout.id)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all active:scale-95',
              isLiked
                ? 'border-accent/40 bg-accent-soft text-accent'
                : 'border-line bg-surface-elevated/60 text-ink-secondary hover:text-ink hover:border-ink-muted/40'
            )}
          >
            <Flame
              className={cn(
                'h-4 w-4 transition-transform',
                isLiked && 'fill-current scale-110'
              )}
            />
            <span className="tabular-nums">{workout.kudos_count}</span>
            <span className="hidden sm:inline">Kudos</span>
          </button>

          <button
            onClick={() => onOpenComments(workout)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface-elevated/60 px-3 py-1.5 text-xs font-semibold text-ink-secondary hover:text-ink hover:border-ink-muted/40 transition-colors"
          >
            <MessageSquare className="h-4 w-4" />
            <span className="tabular-nums">{workout.comments_count}</span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => (onOpenShare ? onOpenShare(workout) : void handleShare())}
            className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-ink-muted hover:text-accent hover:bg-surface-elevated transition-colors"
            title="Create shareable card"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-success" />
                <span className="text-success">Copied</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Share</span>
              </>
            )}
          </button>
          {isOwner && (
            <button
              onClick={() => {
                if (confirm(`Delete "${workout.title}"? This cannot be undone.`)) {
                  deleteWorkout(workout.id);
                }
              }}
              className="inline-flex items-center justify-center rounded-xl p-1.5 text-ink-muted hover:text-danger hover:bg-danger/10 transition-colors"
              aria-label="Delete workout"
              title="Delete workout"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </Card>
  );
}
