'use client';

import { useMemo, useState } from 'react';
import {
  Users,
  Trophy,
  MapPin,
  Check,
  Plus,
  Flame,
  BarChart3,
  Lock,
  ChevronRight,
} from 'lucide-react';
import type { Challenge, Club, Workout } from '@/types/database';
import { useAppStore } from '@/lib/store/useAppStore';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { WorkoutCard } from '@/components/feed/WorkoutCard';
import { CommentsDrawer } from '@/components/feed/CommentsDrawer';
import { EventsSection } from '@/components/events/EventsSection';
import { formatVolume } from '@/lib/utils/format';
import { LeaderboardModal } from './LeaderboardModal';
import { CreateClubModal } from './CreateClubModal';
import { CreateChallengeModal } from './CreateChallengeModal';
import { ClubDetailModal } from './ClubDetailModal';
import { cn } from '@/lib/utils/cn';

export function ClubsHub() {
  const [tab, setTab] = useState<'clubs' | 'challenges' | 'events' | 'feed'>('clubs');
  const [selectedChallenge, setSelectedChallenge] = useState<Challenge | null>(null);
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [createClubOpen, setCreateClubOpen] = useState(false);
  const [createChallengeOpen, setCreateChallengeOpen] = useState(false);
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string | null>(null);

  const clubs = useAppStore((s) => s.clubs);
  const challenges = useAppStore((s) => s.challenges);
  const workouts = useAppStore((s) => s.workouts);
  const toggleJoinClub = useAppStore((s) => s.toggleJoinClub);
  const toggleJoinChallenge = useAppStore((s) => s.toggleJoinChallenge);
  const unit = useAppStore((s) => s.getCurrentProfile().preferred_unit);

  const selectedClub: Club | null =
    clubs.find((c) => c.id === selectedClubId) ?? null;

  const joinedClubIds = useMemo(
    () => new Set(clubs.filter((c) => c.is_joined).map((c) => c.id)),
    [clubs]
  );

  const clubFeedWorkouts = useMemo(
    () =>
      workouts
        .filter((w) => w.club_id && joinedClubIds.has(w.club_id))
        .sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime()),
    [workouts, joinedClubIds]
  );

  const selectedWorkout: Workout | null =
    workouts.find((w) => w.id === selectedWorkoutId) ?? null;

  const formatMetric = (metric: Challenge['metric'], val: number) => {
    if (metric === 'total_volume_kg') return formatVolume(val, unit);
    if (metric === 'workout_count') return `${Math.round(val)} sessions`;
    if (metric === 'total_sets') return `${Math.round(val)} sets`;
    return `${val.toFixed(1)} km`;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-ink">
            Clubs & Community
          </h1>
          <p className="mt-0.5 text-sm text-ink-muted">
            Tap any club for leaderboards, member tags & nearby events.
          </p>
        </div>

        {(tab === 'clubs' || tab === 'challenges') && (
          <Button
            variant="primary"
            size="sm"
            onClick={() =>
              tab === 'clubs' ? setCreateClubOpen(true) : setCreateChallengeOpen(true)
            }
          >
            <Plus className="h-3.5 w-3.5" />
            {tab === 'clubs' ? 'Club' : 'Challenge'}
          </Button>
        )}
      </div>

      {/* Segmented Hub Navigation */}
      <div className="grid grid-cols-4 gap-1 rounded-xl border border-line bg-surface p-1">
        {(
          [
            { id: 'clubs', label: 'Clubs' },
            { id: 'challenges', label: 'Challenges' },
            { id: 'events', label: 'Events' },
            { id: 'feed', label: 'Feed' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={cn(
              'rounded-lg py-2 text-xs font-bold transition-all',
              tab === item.id
                ? 'bg-surface-elevated text-ink shadow-sm border border-line'
                : 'text-ink-muted hover:text-ink'
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* CLUBS TAB — Fully clickable cards opening ClubDetailModal */}
      {tab === 'clubs' && (
        <div className="space-y-3">
          {clubs.map((club) => (
            <Card
              key={club.id}
              className="p-4 cursor-pointer hover:border-accent/45 transition-all"
            >
              <div
                onClick={() => setSelectedClubId(club.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setSelectedClubId(club.id);
                }}
                className="flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent border border-accent/30">
                    <Flame className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-extrabold text-ink truncate">
                        {club.name}
                      </h3>
                      {club.is_private && (
                        <Lock className="h-3 w-3 text-ink-muted shrink-0" />
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-ink-secondary leading-relaxed">
                      {club.description}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-ink-muted">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {club.member_count} members
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {club.location}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-accent font-bold">
                        Leaderboard <ChevronRight className="h-3 w-3" />
                      </span>
                    </div>
                  </div>
                </div>
                <Button
                  variant={club.is_joined ? 'secondary' : 'primary'}
                  size="sm"
                  className="shrink-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleJoinClub(club.id);
                  }}
                >
                  {club.is_joined ? 'Joined' : 'Join'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* CHALLENGES TAB */}
      {tab === 'challenges' && (
        <div className="space-y-3">
          {challenges.map((ch) => {
            const pct = Math.min(100, Math.round((ch.current_value / ch.target_value) * 100));
            const done = ch.completed_at !== null || pct >= 100;
            return (
              <Card key={ch.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-extrabold text-ink">{ch.title}</h3>
                      {done && (
                        <Badge variant="pr">
                          <Trophy className="h-3 w-3" />
                          Earned
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-ink-secondary">{ch.description}</p>
                  </div>
                  <Button
                    variant={ch.is_joined ? 'secondary' : 'primary'}
                    size="sm"
                    onClick={() => toggleJoinChallenge(ch.id)}
                  >
                    {ch.is_joined ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Joined
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" />
                        Join
                      </>
                    )}
                  </Button>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] font-mono mb-1.5">
                    <span className="font-bold text-ink tabular-nums">
                      {formatMetric(ch.metric, ch.current_value)} /{' '}
                      {formatMetric(ch.metric, ch.target_value)}
                    </span>
                    <span className="text-ink-muted">
                      {pct}% · {ch.participants_count} athletes
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-surface-elevated overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: done ? '#B9F36B' : ch.badge_color,
                      }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end border-t border-line pt-2.5">
                  <button
                    onClick={() => setSelectedChallenge(ch)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:underline"
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    View Leaderboard
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* NEARBY PHYSICAL EVENTS TAB */}
      {tab === 'events' && <EventsSection />}

      {/* CLUB FEED TAB */}
      {tab === 'feed' && (
        <div className="space-y-3.5">
          {clubFeedWorkouts.length === 0 ? (
            <Card className="p-8 text-center">
              <Users className="mx-auto h-8 w-8 text-ink-muted" />
              <p className="mt-2 text-sm font-bold text-ink">No club posts yet</p>
              <p className="mt-1 text-xs text-ink-muted">
                Join a club to see sessions tagged by your teammates.
              </p>
            </Card>
          ) : (
            clubFeedWorkouts.map((wk) => (
              <WorkoutCard
                key={wk.id}
                workout={wk}
                onOpenComments={(w) => setSelectedWorkoutId(w.id)}
              />
            ))
          )}
        </div>
      )}

      <ClubDetailModal
        club={selectedClub}
        onClose={() => setSelectedClubId(null)}
        onOpenComments={(w) => {
          setSelectedClubId(null);
          setSelectedWorkoutId(w.id);
        }}
      />
      <LeaderboardModal
        challenge={selectedChallenge}
        onClose={() => setSelectedChallenge(null)}
      />
      <CreateClubModal
        open={createClubOpen}
        onClose={() => setCreateClubOpen(false)}
      />
      <CreateChallengeModal
        open={createChallengeOpen}
        onClose={() => setCreateChallengeOpen(false)}
      />
      <CommentsDrawer
        workout={selectedWorkout}
        onClose={() => setSelectedWorkoutId(null)}
      />
    </div>
  );
}
