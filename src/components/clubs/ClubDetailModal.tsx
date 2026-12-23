'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  X,
  Users,
  MapPin,
  Medal,
  Flame,
  UserPlus,
  UserCheck,
  Dumbbell,
  Lock,
} from 'lucide-react';
import type { Club, Workout } from '@/types/database';
import { useAppStore } from '@/lib/store/useAppStore';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { WorkoutCard } from '@/components/feed/WorkoutCard';
import {
  computeClubPerformanceScore,
  computePerformanceTags,
} from '@/lib/utils/performanceTags';
import { formatVolume } from '@/lib/utils/format';
import { formatDistance } from '@/lib/utils/geo';
import { cn } from '@/lib/utils/cn';

type RankMetric = 'score' | 'volume' | 'workouts' | 'streak';

export function ClubDetailModal({
  club,
  onClose,
  onOpenComments,
}: {
  club: Club | null;
  onClose: () => void;
  onOpenComments: (workout: Workout) => void;
}) {
  const [tab, setTab] = useState<'leaderboard' | 'members' | 'feed'>('leaderboard');
  const [rankBy, setRankBy] = useState<RankMetric>('score');

  const profiles = useAppStore((s) => s.profiles);
  const clubMembers = useAppStore((s) => s.clubMembers);
  const personalRecords = useAppStore((s) => s.personalRecords);
  const workouts = useAppStore((s) => s.workouts);
  const follows = useAppStore((s) => s.follows);
  const currentUserId = useAppStore((s) => s.currentUserId);
  const toggleJoinClub = useAppStore((s) => s.toggleJoinClub);
  const toggleFollow = useAppStore((s) => s.toggleFollow);
  const openPublicProfile = useAppStore((s) => s.openPublicProfile);
  const unit = useAppStore((s) => s.getCurrentProfile().preferred_unit);

  const myFollowing = useMemo(() => follows[currentUserId] ?? [], [follows, currentUserId]);

  const membersList = useMemo(() => {
    if (!club) return [];
    const ids = clubMembers[club.id] ?? [];
    const uniqueIds = new Set(ids);
    if (club.is_joined) uniqueIds.add(currentUserId);

    return profiles
      .filter((p) => uniqueIds.has(p.id))
      .map((p) => {
        const prCount = personalRecords.filter((pr) => pr.user_id === p.id).length;
        return {
          profile: p,
          prCount,
          score: computeClubPerformanceScore(p),
          tags: computePerformanceTags(p, prCount),
        };
      });
  }, [club, clubMembers, profiles, personalRecords, currentUserId]);

  const rankedMembers = useMemo(() => {
    return [...membersList].sort((a, b) => {
      if (rankBy === 'volume') return b.profile.total_volume_kg - a.profile.total_volume_kg;
      if (rankBy === 'workouts') return b.profile.total_workouts - a.profile.total_workouts;
      if (rankBy === 'streak') return b.profile.current_weekly_streak - a.profile.current_weekly_streak;
      return b.score - a.score;
    });
  }, [membersList, rankBy]);

  const clubPosts = useMemo(() => {
    if (!club) return [];
    return workouts
      .filter((w) => w.club_id === club.id)
      .sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime());
  }, [club, workouts]);

  if (!club) return null;

  const formatRankValue = (row: (typeof rankedMembers)[number]) => {
    if (rankBy === 'volume') return formatVolume(row.profile.total_volume_kg, unit);
    if (rankBy === 'workouts') return `${row.profile.total_workouts} logs`;
    if (rankBy === 'streak') return `${row.profile.current_weekly_streak}w streak`;
    return `${row.score.toLocaleString()} pts`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl border border-line bg-surface shadow-2xl flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="border-b border-line p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent border border-accent/30">
                <Flame className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-black text-ink truncate">{club.name}</h2>
                  {club.is_private && <Lock className="h-3.5 w-3.5 text-ink-muted shrink-0" />}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-ink-muted">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    {club.member_count} members
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {club.location}
                  </span>
                  <Badge variant="muted" className="py-0 px-1.5 text-[10px] uppercase">
                    {club.primary_sport}
                  </Badge>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-elevated"
              aria-label="Close club"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="text-xs leading-relaxed text-ink-secondary">{club.description}</p>

          <div className="flex items-center gap-2">
            <Button
              variant={club.is_joined ? 'secondary' : 'primary'}
              size="sm"
              className="flex-1"
              onClick={() => toggleJoinClub(club.id)}
            >
              {club.is_joined ? 'Joined ✓' : 'Join Club'}
            </Button>
            <Link href="/record" className="flex-1" onClick={onClose}>
              <Button variant="secondary" size="sm" className="w-full">
                <Dumbbell className="h-3.5 w-3.5" />
                Log Session
              </Button>
            </Link>
          </div>

          {/* Club Sub-Tabs */}
          <div className="flex items-center gap-1 rounded-xl border border-line bg-canvas p-1">
            {(
              [
                { id: 'leaderboard', label: 'Leaderboard' },
                { id: 'members', label: `Members (${rankedMembers.length})` },
                { id: 'feed', label: `Feed (${clubPosts.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  'flex-1 rounded-lg py-1.5 text-xs font-bold transition-all',
                  tab === t.id
                    ? 'bg-surface-elevated text-ink border border-line'
                    : 'text-ink-muted hover:text-ink'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {tab === 'leaderboard' && (
            <>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {(
                  [
                    { id: 'score', label: 'Overall Score' },
                    { id: 'volume', label: 'Volume' },
                    { id: 'workouts', label: 'Workouts' },
                    { id: 'streak', label: 'Streak' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setRankBy(m.id)}
                    className={cn(
                      'shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors',
                      rankBy === m.id
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-line bg-canvas text-ink-muted hover:text-ink'
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="divide-y divide-line rounded-xl border border-line bg-canvas/50 overflow-hidden">
                {rankedMembers.map((row, idx) => {
                  const rank = idx + 1;
                  const isMe = row.profile.id === currentUserId;
                  const isFollowing = myFollowing.includes(row.profile.id);
                  return (
                    <div
                      key={row.profile.id}
                      onClick={() => openPublicProfile(row.profile.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') openPublicProfile(row.profile.id);
                      }}
                      className={cn(
                        'p-3 flex items-center gap-3 cursor-pointer hover:bg-surface-elevated/60 transition-colors',
                        isMe && 'bg-accent-soft/35'
                      )}
                    >
                      <div className="w-7 text-center shrink-0">
                        {rank <= 3 ? (
                          <Medal
                            className={cn(
                              'h-5 w-5 mx-auto',
                              rank === 1
                                ? 'text-accent'
                                : rank === 2
                                ? 'text-[#F5F5F2]'
                                : 'text-[#777C86]'
                            )}
                          />
                        ) : (
                          <span className="font-mono text-xs font-bold text-ink-muted">
                            #{rank}
                          </span>
                        )}
                      </div>
                      <Avatar
                        name={row.profile.display_name}
                        src={row.profile.avatar_url}
                        size="sm"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-ink truncate">
                            {row.profile.display_name}{' '}
                            {isMe && <span className="text-accent">(You)</span>}
                          </p>
                          <span className="font-mono text-xs font-black tabular-nums text-accent shrink-0">
                            {formatRankValue(row)}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex flex-wrap gap-1">
                            {row.tags.slice(0, 2).map((tag) => (
                              <span
                                key={tag.id}
                                className={cn(
                                  'inline-flex items-center rounded-full border px-1.5 py-0 text-[9px] font-bold',
                                  tag.className
                                )}
                              >
                                {tag.label}
                              </span>
                            ))}
                          </div>
                          {!isMe && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleFollow(row.profile.id);
                              }}
                              className={cn(
                                'inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-bold shrink-0 transition-colors',
                                isFollowing
                                  ? 'border-line bg-surface-elevated text-ink-secondary'
                                  : 'border-accent bg-accent text-accent-foreground'
                              )}
                            >
                              {isFollowing ? (
                                <>
                                  <UserCheck className="h-3 w-3 text-accent" />
                                  Following
                                </>
                              ) : (
                                <>
                                  <UserPlus className="h-3 w-3" />
                                  Follow
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'members' && (
            <div className="space-y-2.5">
              {rankedMembers.map((row) => {
                const isMe = row.profile.id === currentUserId;
                const isFollowing = myFollowing.includes(row.profile.id);
                return (
                  <div
                    key={row.profile.id}
                    className="rounded-xl border border-line bg-canvas/60 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openPublicProfile(row.profile.id)}
                        className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-85 transition-opacity"
                      >
                        <Avatar
                          name={row.profile.display_name}
                          src={row.profile.avatar_url}
                          size="md"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-ink truncate">
                            {row.profile.display_name}
                          </p>
                          <p className="text-[11px] text-ink-muted truncate">
                            @{row.profile.username} · {row.profile.primary_focus}
                          </p>
                        </div>
                      </button>
                      {!isMe && (
                        <Button
                          variant={isFollowing ? 'secondary' : 'primary'}
                          size="sm"
                          onClick={() => toggleFollow(row.profile.id)}
                        >
                          {isFollowing ? (
                            <>
                              <UserCheck className="h-3.5 w-3.5" />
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

                    {/* Auto Performance Tags */}
                    <div className="flex flex-wrap gap-1.5">
                      {row.tags.map((tag) => (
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

                    <div className="grid grid-cols-3 gap-2 text-[10px] font-mono text-ink-muted border-t border-line/70 pt-2 tabular-nums">
                      <span>{row.profile.total_workouts} workouts</span>
                      <span>{formatVolume(row.profile.total_volume_kg, unit)}</span>
                      <span className="text-right">
                        {formatDistance(row.profile.total_distance_m, unit)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'feed' && (
            <div className="space-y-3">
              {clubPosts.length === 0 ? (
                <p className="py-8 text-center text-xs text-ink-muted">
                  No club workouts posted yet. Log a session to kick things off!
                </p>
              ) : (
                clubPosts.map((wk) => (
                  <WorkoutCard
                    key={wk.id}
                    workout={wk}
                    onOpenComments={(w) => onOpenComments(w)}
                  />
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
