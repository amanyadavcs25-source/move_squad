'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Trophy,
  Flame,
  MapPin,
  Search,
  Settings,
  Shield,
  Timer,
  LogIn,
  LogOut,
  Award,
  CheckCircle2,
  HelpCircle,
  Download,
  Share2,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { computePerformanceTags } from '@/lib/utils/performanceTags';
import { cn } from '@/lib/utils/cn';
import { useAppStore } from '@/lib/store/useAppStore';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatDateShort, formatVolume, formatWeight } from '@/lib/utils/format';
import { formatDistance } from '@/lib/utils/geo';
import { FollowListModal } from './FollowListModal';
import type { WorkoutVisibility } from '@/types/database';

export function ProfileView() {
  const [socialModal, setSocialModal] = useState<'followers' | 'following' | 'search' | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  const router = useRouter();
  const profile = useAppStore((s) => s.getCurrentProfile());
  const authUser = useAppStore((s) => s.authUser);
  const clearAuthenticatedUser = useAppStore((s) => s.clearAuthenticatedUser);
  const follows = useAppStore((s) => s.follows);
  const exercises = useAppStore((s) => s.exercises);
  const personalRecords = useAppStore((s) => s.personalRecords);
  const challenges = useAppStore((s) => s.challenges);
  const workouts = useAppStore((s) => s.workouts);
  const bodyMetrics = useAppStore((s) => s.bodyMetrics);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const showToast = useAppStore((s) => s.showToast);

  const handleInviteFriends = async () => {
    const url = typeof window !== 'undefined' ? `${window.location.origin}/auth` : '';
    const text = 'Train with me on VYRO — Move with purpose.';
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Join VYRO', text, url });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${text} ${url}`);
        showToast('Invite link copied!');
      }
    } catch {
      // Canceled
    }
  };

  const handleExportData = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      app: 'VYRO',
      profile,
      workouts: workouts.filter((w) => w.user_id === profile.id),
      personal_records: myPRs,
      body_metrics: bodyMetrics,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vyro-backup-${profile.username}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const unit = profile.preferred_unit;
  const followingCount = (follows[profile.id] ?? []).length;
  const followersCount = useMemo(
    () =>
      Object.values(follows).filter((list) => list.includes(profile.id)).length,
    [follows, profile.id]
  );

  const myPRs = useMemo(
    () =>
      personalRecords
        .filter((pr) => pr.user_id === profile.id)
        .sort((a, b) => b.best_e1rm_kg - a.best_e1rm_kg),
    [personalRecords, profile.id]
  );

  const trophies = useMemo(
    () => challenges.filter((c) => c.completed_at !== null),
    [challenges]
  );

  const performanceTags = useMemo(
    () => computePerformanceTags(profile, myPRs.length),
    [profile, myPRs.length]
  );

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <Card className="p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <Avatar name={profile.display_name} src={profile.avatar_url} size="xl" />
            <div className="min-w-0">
              <h1 className="text-xl font-black tracking-tight text-ink truncate">
                {profile.display_name}
              </h1>
              <p className="text-xs font-medium text-ink-muted">@{profile.username}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <Badge variant="accent">{profile.primary_focus}</Badge>
                {performanceTags.slice(0, 2).map((tag) => (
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
                {profile.location && (
                  <span className="inline-flex items-center gap-0.5 text-[11px] text-ink-muted">
                    <MapPin className="h-3 w-3" />
                    {profile.location}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href="/help"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-elevated text-ink border border-line hover:border-accent/45 transition-colors"
              aria-label="Help Center"
              title="Help Center"
            >
              <HelpCircle className="h-4 w-4" />
            </Link>
            <Button
              variant="secondary"
              size="icon"
              onClick={() => setSocialModal('search')}
              aria-label="Search athletes"
            >
              <Search className="h-4 w-4" />
            </Button>
            <Button
              variant={showSettings ? 'primary' : 'secondary'}
              size="icon"
              onClick={() => setShowSettings(!showSettings)}
              aria-label="Privacy & preferences"
            >
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {profile.bio && (
          <p className="text-sm leading-relaxed text-ink-secondary">{profile.bio}</p>
        )}

        {/* Social Graph Counts */}
        <div className="flex items-center gap-5 text-xs pt-1">
          <button
            onClick={() => setSocialModal('followers')}
            className="hover:text-accent transition-colors"
          >
            <span className="font-black text-ink text-sm tabular-nums">
              {followersCount}
            </span>{' '}
            <span className="text-ink-muted">Followers</span>
          </button>
          <button
            onClick={() => setSocialModal('following')}
            className="hover:text-accent transition-colors"
          >
            <span className="font-black text-ink text-sm tabular-nums">
              {followingCount}
            </span>{' '}
            <span className="text-ink-muted">Following</span>
          </button>
          {authUser ? (
            <div className="ml-auto flex items-center gap-2">
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Live
              </span>
              <button
                onClick={() => {
                  const supabase = createClient();
                  if (supabase) {
                    void supabase.auth.signOut().then(() => {
                      clearAuthenticatedUser();
                      router.push('/auth');
                    });
                  } else {
                    clearAuthenticatedUser();
                    router.push('/auth');
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-danger/35 bg-danger/10 px-3 py-1.5 text-xs font-bold text-danger hover:bg-danger/20 transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-accent px-3 py-1.5 text-xs font-bold text-accent-foreground hover:bg-accent-hover transition-colors"
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign In
            </Link>
          )}
        </div>

        {/* Fitness Stat Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 border-t border-line pt-4">
          <div className="rounded-xl bg-surface-elevated/60 border border-line p-2.5">
            <p className="text-[10px] font-bold uppercase text-ink-muted">Workouts</p>
            <p className="mt-0.5 text-lg font-black tabular-nums text-ink">
              {profile.total_workouts}
            </p>
          </div>
          <div className="rounded-xl bg-surface-elevated/60 border border-line p-2.5">
            <p className="text-[10px] font-bold uppercase text-ink-muted">Streak</p>
            <p className="mt-0.5 text-lg font-black tabular-nums text-accent inline-flex items-center gap-1">
              <Flame className="h-4 w-4 fill-current" />
              {profile.current_weekly_streak}w
            </p>
          </div>
          <div className="rounded-xl bg-surface-elevated/60 border border-line p-2.5">
            <p className="text-[10px] font-bold uppercase text-ink-muted">Volume</p>
            <p className="mt-0.5 text-base font-black tabular-nums text-ink truncate">
              {formatVolume(profile.total_volume_kg, unit)}
            </p>
          </div>
          <div className="rounded-xl bg-surface-elevated/60 border border-line p-2.5">
            <p className="text-[10px] font-bold uppercase text-ink-muted">Distance</p>
            <p className="mt-0.5 text-base font-black tabular-nums text-ink truncate">
              {formatDistance(profile.total_distance_m, unit)}
            </p>
          </div>
        </div>
      </Card>

      {/* Privacy & Training Preferences Drawer */}
      {showSettings && (
        <Card className="p-4 space-y-4 border-accent/30">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-extrabold text-ink">
              Profile, Privacy & Training Defaults
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-bold text-ink-secondary mb-1">
                Display Name
              </label>
              <input
                type="text"
                value={profile.display_name}
                onChange={(e) => updateProfile({ display_name: e.target.value })}
                className="w-full h-9 rounded-xl border border-line bg-canvas px-2.5 text-ink font-semibold"
              />
            </div>
            <div>
              <label className="block font-bold text-ink-secondary mb-1">
                Training Focus
              </label>
              <select
                value={profile.primary_focus}
                onChange={(e) => updateProfile({ primary_focus: e.target.value })}
                className="w-full h-9 rounded-xl border border-line bg-canvas px-2.5 text-ink font-semibold"
              >
                <option>Strength</option>
                <option>Powerbuilding</option>
                <option>Powerlifting</option>
                <option>Hypertrophy</option>
                <option>Hybrid Athlete</option>
                <option>Running & Endurance</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-ink-secondary mb-1">
                City / Location
              </label>
              <input
                type="text"
                value={profile.location ?? ''}
                onChange={(e) => updateProfile({ location: e.target.value })}
                placeholder="e.g., Mumbai, IN"
                className="w-full h-9 rounded-xl border border-line bg-canvas px-2.5 text-ink"
              />
            </div>
            <div>
              <label className="block font-bold text-ink-secondary mb-1">
                Bio
              </label>
              <input
                type="text"
                maxLength={280}
                value={profile.bio}
                onChange={(e) => updateProfile({ bio: e.target.value })}
                placeholder="Your goals, split, or tagline"
                className="w-full h-9 rounded-xl border border-line bg-canvas px-2.5 text-ink"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 text-xs border-t border-line pt-3">
            <div>
              <label className="block font-bold text-ink-secondary mb-1">
                Default Workout Visibility
              </label>
              <select
                value={profile.default_visibility}
                onChange={(e) =>
                  updateProfile({
                    default_visibility: e.target.value as WorkoutVisibility,
                  })
                }
                className="w-full h-9 rounded-xl border border-line bg-canvas px-2.5 text-ink font-semibold"
              >
                <option value="public">Public (Everyone)</option>
                <option value="followers">Followers Only</option>
                <option value="private">Private (Only Me)</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-ink-secondary mb-1 flex items-center gap-1">
                <Timer className="h-3.5 w-3.5" />
                Default Rest Timer (sec)
              </label>
              <input
                type="number"
                min={15}
                max={600}
                step={15}
                value={profile.default_rest_seconds}
                onChange={(e) =>
                  updateProfile({
                    default_rest_seconds: Math.max(15, Number(e.target.value) || 120),
                  })
                }
                className="w-full h-9 rounded-xl border border-line bg-canvas px-2.5 text-ink font-mono font-bold"
              />
            </div>
          </div>

          <div className="rounded-xl border border-line bg-canvas p-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-ink">GPS Privacy Zone</p>
              <p className="text-[11px] text-ink-muted">
                Mask start/end coordinates within {profile.gps_privacy_radius_m}m of your gym or home.
              </p>
            </div>
            <input
              type="checkbox"
              checked={profile.gps_privacy_enabled}
              onChange={(e) =>
                updateProfile({ gps_privacy_enabled: e.target.checked })
              }
              className="h-4 w-4 accent-[#B9F36B]"
            />
          </div>

          <div className="flex items-center justify-between border-t border-line pt-3 gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Button variant="primary" size="sm" onClick={() => void handleInviteFriends()}>
                <Share2 className="h-3.5 w-3.5" />
                Invite Friends
              </Button>
              <Button variant="secondary" size="sm" onClick={handleExportData}>
                <Download className="h-3.5 w-3.5 text-accent" />
                Export JSON
              </Button>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-ink-muted">
              <Link href="/privacy" className="hover:text-accent">Privacy</Link>
              <Link href="/terms" className="hover:text-accent">Terms</Link>
            </div>
          </div>
        </Card>
      )}

      {/* Trophy Case */}
      <Card className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-ink flex items-center gap-2">
            <Award className="h-4 w-4 text-pr" />
            Trophy Case ({trophies.length})
          </h2>
          <Link href="/clubs" className="text-xs font-bold text-accent hover:underline">
            View Challenges
          </Link>
        </div>
        {trophies.length === 0 ? (
          <p className="text-xs text-ink-muted py-2">
            Complete a monthly challenge to earn your first trophy badge.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {trophies.map((tr) => (
              <div
                key={tr.id}
                className="flex items-center gap-3 rounded-xl border border-pr/30 bg-pr-soft/50 p-3"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pr text-black font-black">
                  <Trophy className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-ink truncate">{tr.title}</p>
                  <p className="text-[10px] text-ink-muted">
                    Earned {tr.completed_at ? formatDateShort(tr.completed_at) : ''}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Personal Records Showcase */}
      <Card className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-ink flex items-center gap-2">
            <Trophy className="h-4 w-4 text-accent" />
            Personal Records ({myPRs.length})
          </h2>
          <Link href="/progress" className="text-xs font-bold text-accent hover:underline">
            Analytics
          </Link>
        </div>

        <div className="divide-y divide-line">
          {myPRs.map((pr) => {
            const ex = exercises.find((e) => e.id === pr.exercise_id);
            return (
              <div
                key={pr.exercise_id}
                className="flex items-center justify-between py-2.5 gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-ink truncate">
                    {ex?.name ?? 'Exercise'}
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    {formatDateShort(pr.achieved_at)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-black font-mono tabular-nums text-pr">
                    {formatWeight(pr.best_weight_kg, unit)}
                    <span className="text-xs font-semibold text-ink-muted">
                      {' '}× {pr.best_weight_reps}
                    </span>
                  </p>
                  <p className="text-[10px] font-mono text-ink-muted tabular-nums">
                    e1RM: {formatWeight(pr.best_e1rm_kg, unit)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <FollowListModal mode={socialModal} onClose={() => setSocialModal(null)} />
    </div>
  );
}
