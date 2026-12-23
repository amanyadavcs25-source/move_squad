'use client';

import { useMemo } from 'react';
import { X, Trophy, Medal, UserPlus, UserCheck } from 'lucide-react';
import type { Challenge } from '@/types/database';
import { useAppStore } from '@/lib/store/useAppStore';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { formatVolume } from '@/lib/utils/format';
import { computePerformanceTags } from '@/lib/utils/performanceTags';
import { cn } from '@/lib/utils/cn';

export function LeaderboardModal({
  challenge,
  onClose,
}: {
  challenge: Challenge | null;
  onClose: () => void;
}) {
  const leaderboard = useAppStore((s) => s.leaderboard);
  const profiles = useAppStore((s) => s.profiles);
  const personalRecords = useAppStore((s) => s.personalRecords);
  const currentUserId = useAppStore((s) => s.currentUserId);
  const follows = useAppStore((s) => s.follows);
  const toggleFollow = useAppStore((s) => s.toggleFollow);
  const openPublicProfile = useAppStore((s) => s.openPublicProfile);
  const unit = useAppStore((s) => s.getCurrentProfile().preferred_unit);
  const myFollowing = follows[currentUserId] ?? [];

  const ranked = useMemo(() => {
    if (!challenge) return [];
    const entries = leaderboard.filter((e) => e.challenge_id === challenge.id);
    // Keep current user's latest live challenge value synced on the board
    const synced = entries.map((e) =>
      e.user_id === currentUserId
        ? { ...e, value: challenge.current_value, completed_at: challenge.completed_at }
        : e
    );
    if (!synced.some((e) => e.user_id === currentUserId) && challenge.is_joined) {
      synced.push({
        challenge_id: challenge.id,
        user_id: currentUserId,
        value: challenge.current_value,
        completed_at: challenge.completed_at,
      });
    }
    return synced.sort((a, b) => b.value - a.value);
  }, [challenge, leaderboard, currentUserId]);

  if (!challenge) return null;

  const formatMetric = (val: number) => {
    if (challenge.metric === 'total_volume_kg') return formatVolume(val, unit);
    if (challenge.metric === 'workout_count') return `${Math.round(val)} sessions`;
    if (challenge.metric === 'total_sets') return `${Math.round(val)} sets`;
    return `${val.toFixed(1)} km`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-2xl border border-line bg-surface shadow-2xl flex flex-col max-h-[82vh]">
        <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Trophy className="h-4 w-4 text-pr" />
              <h3 className="text-sm font-extrabold text-ink truncate">
                {challenge.title}
              </h3>
            </div>
            <p className="text-[11px] text-ink-muted">
              Target: {formatMetric(challenge.target_value)} · {ranked.length} ranked
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-elevated"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-line">
          {ranked.map((row, idx) => {
            const rank = idx + 1;
            const athleteProfile = profiles.find((p) => p.id === row.user_id);
            const athlete = athleteProfile ?? {
              display_name: 'Athlete',
              username: 'athlete',
              avatar_url: null,
            };
            const topTag = athleteProfile
              ? computePerformanceTags(
                  athleteProfile,
                  personalRecords.filter((pr) => pr.user_id === athleteProfile.id).length
                )[0]
              : null;
            const isMe = row.user_id === currentUserId;
            const isFollowing = myFollowing.includes(row.user_id);
            const pct = Math.min(100, Math.round((row.value / challenge.target_value) * 100));

            return (
              <div
                key={row.user_id}
                onClick={() => openPublicProfile(row.user_id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') openPublicProfile(row.user_id);
                }}
                className={cn(
                  'px-4 py-3 flex items-center gap-3 cursor-pointer hover:bg-surface-elevated/60 transition-colors',
                  isMe && 'bg-accent-soft/45'
                )}
              >
                <div className="w-7 text-center shrink-0">
                  {rank <= 3 ? (
                    <Medal
                      className={cn(
                        'h-5 w-5 mx-auto',
                        rank === 1
                          ? 'text-amber-400'
                          : rank === 2
                          ? 'text-slate-300'
                          : 'text-orange-400'
                      )}
                    />
                  ) : (
                    <span className="font-mono text-xs font-bold text-ink-muted">
                      #{rank}
                    </span>
                  )}
                </div>

                <Avatar name={athlete.display_name} src={athlete.avatar_url} size="sm" />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-ink truncate">
                      {athlete.display_name} {isMe && <span className="text-accent">(You)</span>}
                      {topTag && (
                        <span
                          className={cn(
                            'ml-1.5 inline-flex items-center rounded-full border px-1.5 py-0 text-[9px] font-bold align-middle',
                            topTag.className
                          )}
                        >
                          {topTag.label}
                        </span>
                      )}
                    </p>
                    <span className="font-mono text-xs font-black tabular-nums text-ink shrink-0">
                      {formatMetric(row.value)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-surface-elevated overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: row.completed_at ? '#F5B942' : challenge.badge_color,
                        }}
                      />
                    </div>
                    {row.completed_at ? (
                      <Badge variant="pr" className="py-0 px-1.5 text-[9px]">
                        Done
                      </Badge>
                    ) : (
                      <span className="font-mono text-[10px] text-ink-muted w-8 text-right">
                        {pct}%
                      </span>
                    )}
                    {!isMe && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFollow(row.user_id);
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
      </div>
    </div>
  );
}
