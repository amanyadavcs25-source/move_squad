'use client';

import { useMemo } from 'react';
import { Flame, Target } from 'lucide-react';
import { useAppStore } from '@/lib/store/useAppStore';
import { Card } from '@/components/ui/Card';

export function WeeklyGoalCard() {
  const workouts = useAppStore((s) => s.workouts);
  const currentUserId = useAppStore((s) => s.currentUserId);
  const profile = useAppStore((s) => s.getCurrentProfile());
  const weeklyGoal = useAppStore((s) => s.weeklyGoal);
  const setWeeklyGoal = useAppStore((s) => s.setWeeklyGoal);

  const sessionsThisWeek = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 24 * 3600 * 1000;
    return workouts.filter(
      (w) => w.user_id === currentUserId && new Date(w.started_at).getTime() >= sevenDaysAgo
    ).length;
  }, [workouts, currentUserId]);

  const pct = Math.min(100, Math.round((sessionsThisWeek / Math.max(1, weeklyGoal)) * 100));
  const r = 24;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - pct / 100);

  return (
    <Card className="p-3.5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="relative h-14 w-14 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 60 60" className="h-14 w-14 -rotate-90">
            <circle
              cx="30"
              cy="30"
              r={r}
              fill="none"
              stroke="var(--border-line)"
              strokeWidth="5"
            />
            <circle
              cx="30"
              cy="30"
              r={r}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={dashOffset}
              className="transition-all duration-500"
            />
          </svg>
          <span className="absolute font-mono text-xs font-black text-ink tabular-nums">
            {sessionsThisWeek}/{weeklyGoal}
          </span>
        </div>

        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted flex items-center gap-1">
            <Target className="h-3 w-3 text-accent" />
            Weekly Goal
          </p>
          <p className="text-sm font-black text-ink">
            {pct >= 100
              ? 'Goal crushed!'
              : `${weeklyGoal - sessionsThisWeek} session${
                  weeklyGoal - sessionsThisWeek === 1 ? '' : 's'
                } to go`}
          </p>
          <p className="text-[11px] text-accent font-bold inline-flex items-center gap-1">
            <Flame className="h-3 w-3 fill-current" />
            {profile.current_weekly_streak}-week streak
          </p>
        </div>
      </div>

      <select
        value={weeklyGoal}
        onChange={(e) => setWeeklyGoal(Number(e.target.value))}
        className="h-8 rounded-lg border border-line bg-canvas px-2 text-[11px] font-bold text-ink-secondary shrink-0"
        aria-label="Set weekly workout goal"
      >
        {[2, 3, 4, 5, 6, 7].map((n) => (
          <option key={n} value={n}>
            {n}/wk
          </option>
        ))}
      </select>
    </Card>
  );
}
