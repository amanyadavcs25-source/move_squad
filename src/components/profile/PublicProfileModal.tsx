'use client';

import { useMemo } from 'react';
import {
  X,
  MapPin,
  Flame,
  Trophy,
  UserPlus,
  UserCheck,
  Swords,
  Dumbbell,
  Navigation,
} from 'lucide-react';
import { useAppStore } from '@/lib/store/useAppStore';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { computePerformanceTags } from '@/lib/utils/performanceTags';
import { formatDateShort, formatRelativeTime, formatVolume, formatWeight } from '@/lib/utils/format';
import { formatDistance, formatPace } from '@/lib/utils/geo';
import { cn } from '@/lib/utils/cn';

export function PublicProfileModal() {
  const selectedAthleteId = useAppStore((s) => s.selectedAthleteId);
  const closePublicProfile = useAppStore((s) => s.closePublicProfile);
  const profiles = useAppStore((s) => s.profiles);
  const currentUserId = useAppStore((s) => s.currentUserId);
  const currentProfile = useAppStore((s) => s.getCurrentProfile());
  const follows = useAppStore((s) => s.follows);
  const toggleFollow = useAppStore((s) => s.toggleFollow);
  const workouts = useAppStore((s) => s.workouts);
  const personalRecords = useAppStore((s) => s.personalRecords);
  const exercises = useAppStore((s) => s.exercises);
  const unit = currentProfile.preferred_unit;

  const athlete = useMemo(
    () => profiles.find((p) => p.id === selectedAthleteId) ?? null,
    [profiles, selectedAthleteId]
  );

  const isMe = athlete?.id === currentUserId;
  const myFollowing = follows[currentUserId] ?? [];
  const isFollowing = athlete ? myFollowing.includes(athlete.id) : false;
  const followsMe = athlete ? (follows[athlete.id] ?? []).includes(currentUserId) : false;

  const followersCount = useMemo(() => {
    if (!athlete) return 0;
    return Object.values(follows).filter((list) => list.includes(athlete.id)).length;
  }, [follows, athlete]);

  const followingCount = athlete ? (follows[athlete.id] ?? []).length : 0;

  const athletePRs = useMemo(() => {
    if (!athlete) return [];
    return personalRecords
      .filter((pr) => pr.user_id === athlete.id)
      .sort((a, b) => b.best_e1rm_kg - a.best_e1rm_kg);
  }, [personalRecords, athlete]);

  const visibleWorkouts = useMemo(() => {
    if (!athlete) return [];
    return workouts
      .filter((w) => {
        if (w.user_id !== athlete.id) return false;
        if (w.visibility === 'private' && !isMe) return false;
        if (w.visibility === 'followers' && !isMe && !isFollowing) return false;
        return true;
      })
      .sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime())
      .slice(0, 4);
  }, [workouts, athlete, isMe, isFollowing]);

  const tags = useMemo(() => {
    if (!athlete) return [];
    return computePerformanceTags(athlete, athletePRs.length);
  }, [athlete, athletePRs.length]);

  if (!selectedAthleteId || !athlete) return null;

  const compareMetrics = [
    {
      label: 'Workouts',
      me: currentProfile.total_workouts,
      them: athlete.total_workouts,
      fmt: (v: number) => `${Math.round(v)}`,
    },
    {
      label: 'Streak',
      me: currentProfile.current_weekly_streak,
      them: athlete.current_weekly_streak,
      fmt: (v: number) => `${Math.round(v)}w`,
    },
    {
      label: 'Volume',
      me: currentProfile.total_volume_kg,
      them: athlete.total_volume_kg,
      fmt: (v: number) => formatVolume(v, unit),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm"
      onClick={closePublicProfile}
    >
      <div
        className="w-full max-w-md rounded-t-3xl sm:rounded-2xl border border-line bg-surface shadow-2xl flex flex-col max-h-[88vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <span className="text-xs font-extrabold uppercase tracking-wider text-ink-muted">
            Athlete Profile
          </span>
          <button
            onClick={closePublicProfile}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-elevated hover:text-ink"
            aria-label="Close profile"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Identity Header */}
          <div className="flex items-start gap-3.5">
            <Avatar name={athlete.display_name} src={athlete.avatar_url} size="xl" />
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-black text-ink truncate">
                {athlete.display_name}
              </h2>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-ink-muted">@{athlete.username}</span>
                {followsMe && !isMe && (
                  <Badge variant="muted" className="text-[9px] py-0 px-1.5">
                    Follows you
                  </Badge>
                )}
              </div>
              {athlete.location && (
                <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-ink-muted">
                  <MapPin className="h-3 w-3 text-accent" />
                  {athlete.location}
                </p>
              )}
            </div>
          </div>

          {/* Performance Tags */}
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="accent">{athlete.primary_focus}</Badge>
            {tags.map((tag) => (
              <span
                key={tag.id}
                className={cn(
                  'inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold',
                  tag.className
                )}
              >
                {tag.label}
              </span>
            ))}
          </div>

          {athlete.bio && (
            <p className="text-xs leading-relaxed text-ink-secondary">{athlete.bio}</p>
          )}

          {/* Follow Action + Social Counts */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-4 text-xs">
              <span>
                <span className="font-black text-ink tabular-nums">{followersCount}</span>{' '}
                <span className="text-ink-muted">Followers</span>
              </span>
              <span>
                <span className="font-black text-ink tabular-nums">{followingCount}</span>{' '}
                <span className="text-ink-muted">Following</span>
              </span>
            </div>

            {!isMe && (
              <Button
                variant={isFollowing ? 'secondary' : 'primary'}
                size="sm"
                onClick={() => toggleFollow(athlete.id)}
              >
                {isFollowing ? (
                  <>
                    <UserCheck className="h-3.5 w-3.5 text-accent" />
                    Following
                  </>
                ) : (
                  <>
                    <UserPlus className="h-3.5 w-3.5" />
                    Follow
                  </>
                )}
              </Button>
            )}
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-4 gap-1.5">
            <div className="rounded-xl bg-canvas border border-line p-2 text-center">
              <p className="text-[9px] font-bold uppercase text-ink-muted">Logs</p>
              <p className="text-sm font-black tabular-nums text-ink mt-0.5">
                {athlete.total_workouts}
              </p>
            </div>
            <div className="rounded-xl bg-canvas border border-line p-2 text-center">
              <p className="text-[9px] font-bold uppercase text-ink-muted">Streak</p>
              <p className="text-sm font-black tabular-nums text-accent mt-0.5 inline-flex items-center justify-center gap-0.5">
                <Flame className="h-3 w-3 fill-current" />
                {athlete.current_weekly_streak}w
              </p>
            </div>
            <div className="rounded-xl bg-canvas border border-line p-2 text-center">
              <p className="text-[9px] font-bold uppercase text-ink-muted">Volume</p>
              <p className="text-xs font-black tabular-nums text-ink mt-1 truncate">
                {formatVolume(athlete.total_volume_kg, unit)}
              </p>
            </div>
            <div className="rounded-xl bg-canvas border border-line p-2 text-center">
              <p className="text-[9px] font-bold uppercase text-ink-muted">Dist</p>
              <p className="text-xs font-black tabular-nums text-ink mt-1 truncate">
                {formatDistance(athlete.total_distance_m, unit)}
              </p>
            </div>
          </div>

          {/* Head-to-Head Comparison (vs You) */}
          {!isMe && (
            <div className="rounded-xl border border-line bg-canvas/70 p-3 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-extrabold text-ink">
                <span className="inline-flex items-center gap-1.5">
                  <Swords className="h-3.5 w-3.5 text-accent" />
                  Head-to-Head
                </span>
                <span className="text-[10px] font-semibold text-ink-muted">
                  You vs {athlete.display_name.split(' ')[0]}
                </span>
              </div>
              {compareMetrics.map((m) => {
                const total = Math.max(1, m.me + m.them);
                const myPct = Math.round((m.me / total) * 100);
                return (
                  <div key={m.label} className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                      <span className="font-bold text-accent">{m.fmt(m.me)}</span>
                      <span className="text-ink-muted font-sans font-semibold uppercase text-[9px]">
                        {m.label}
                      </span>
                      <span className="font-bold text-ink">{m.fmt(m.them)}</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-surface-elevated overflow-hidden flex">
                      <div className="h-full bg-accent" style={{ width: `${myPct}%` }} />
                      <div className="h-full bg-[#777C86]/60" style={{ width: `${100 - myPct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* PR Showcase */}
          {athletePRs.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink-secondary flex items-center gap-1.5">
                <Trophy className="h-3.5 w-3.5 text-accent" />
                Personal Records
              </h3>
              <div className="divide-y divide-line rounded-xl border border-line bg-canvas/50 overflow-hidden">
                {athletePRs.slice(0, 4).map((pr) => {
                  const ex = exercises.find((e) => e.id === pr.exercise_id);
                  return (
                    <div key={pr.exercise_id} className="flex items-center justify-between px-3 py-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-bold text-ink truncate">{ex?.name ?? 'Lift'}</p>
                        <p className="text-[10px] text-ink-muted">{formatDateShort(pr.achieved_at)}</p>
                      </div>
                      <span className="font-mono font-black text-accent tabular-nums shrink-0">
                        {formatWeight(pr.best_weight_kg, unit)} × {pr.best_weight_reps}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Recent Public Activities */}
          <div className="space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink-secondary">
              Recent Activity ({visibleWorkouts.length})
            </h3>
            {visibleWorkouts.length === 0 ? (
              <p className="text-xs text-ink-muted rounded-xl border border-dashed border-line p-4 text-center">
                No public workouts yet{!isFollowing && !isMe ? ' — follow to see followers-only sessions.' : '.'}
              </p>
            ) : (
              <div className="space-y-2">
                {visibleWorkouts.map((wk) => {
                  const isCardio =
                    wk.workout_type === 'run' || wk.workout_type === 'cycle' || wk.workout_type === 'walk';
                  return (
                    <div
                      key={wk.id}
                      className="rounded-xl border border-line bg-canvas/60 px-3 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-elevated text-accent">
                          {isCardio ? <Navigation className="h-3.5 w-3.5" /> : <Dumbbell className="h-3.5 w-3.5" />}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-ink truncate">{wk.title}</p>
                          <p className="text-[10px] text-ink-muted">{formatRelativeTime(wk.started_at)}</p>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] font-bold text-ink-secondary tabular-nums shrink-0">
                        {isCardio
                          ? `${formatDistance(wk.distance_meters, unit)} · ${formatPace(wk.avg_pace_sec_per_km, unit)}`
                          : formatVolume(wk.total_volume_kg, unit)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
