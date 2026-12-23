'use client';

import { useMemo } from 'react';
import { Dumbbell } from 'lucide-react';
import { useAppStore } from '@/lib/store/useAppStore';
import { MUSCLE_LABELS } from '@/lib/utils/fitness';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

function zoneColor(sets: number): string {
  if (sets >= 12) return '#B9F36B'; // High load — electric lime
  if (sets >= 6) return '#88B84A'; // Optimal hypertrophy zone
  if (sets >= 1) return '#777C86'; // Maintenance / recovering — graphite
  return 'rgba(119,124,134,0.22)'; // Untrained
}

export function MuscleSplitCard() {
  const workouts = useAppStore((s) => s.workouts);
  const exercises = useAppStore((s) => s.exercises);
  const currentUserId = useAppStore((s) => s.currentUserId);

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const w of workouts) {
      if (w.user_id !== currentUserId) continue;
      for (const we of w.exercises) {
        const ex = exercises.find((e) => e.id === we.exercise_id);
        if (!ex) continue;
        const working = we.sets.filter((s) => s.is_completed && s.set_type !== 'warmup').length;
        if (working > 0) {
          map[ex.primary_muscle] = (map[ex.primary_muscle] ?? 0) + working;
        }
      }
    }
    return map;
  }, [workouts, exercises, currentUserId]);

  const rows = useMemo(() => {
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const max = entries[0]?.[1] ?? 1;
    return entries.map(([muscle, sets]) => ({
      muscle,
      sets,
      pct: Math.round((sets / max) * 100),
      color: zoneColor(sets),
    }));
  }, [counts]);

  return (
    <Card className="p-4 space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="text-sm font-extrabold text-ink flex items-center gap-2">
          <Dumbbell className="h-4 w-4 text-accent" />
          Muscle Recovery & Split
        </h2>
        <div className="flex items-center gap-2 text-[10px] font-semibold text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#777C86]" /> Maint
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#88B84A]" /> Optimal
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#B9F36B]" /> High
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-4 items-center">
        {/* Stylized Athletic Front/Back Muscle Heatmap */}
        <div className="flex items-center justify-center rounded-xl border border-line bg-[#0b0e14] p-3">
          <svg viewBox="0 0 120 150" className="w-28 h-auto" role="img" aria-label="Muscle heatmap">
            {/* Head */}
            <circle cx="60" cy="18" r="10" fill="rgba(148,163,184,0.22)" />
            {/* Shoulders */}
            <ellipse cx="36" cy="40" rx="10" ry="8" fill={zoneColor(counts.shoulders ?? 0)} />
            <ellipse cx="84" cy="40" rx="10" ry="8" fill={zoneColor(counts.shoulders ?? 0)} />
            {/* Chest */}
            <rect x="44" y="34" width="32" height="19" rx="6" fill={zoneColor(counts.chest ?? 0)} />
            {/* Core */}
            <rect x="47" y="56" width="26" height="24" rx="5" fill={zoneColor(counts.core ?? 0)} />
            {/* Back side glow indicators */}
            <rect x="38" y="55" width="7" height="22" rx="3" fill={zoneColor(counts.back ?? 0)} />
            <rect x="75" y="55" width="7" height="22" rx="3" fill={zoneColor(counts.back ?? 0)} />
            {/* Arms (Biceps/Triceps) */}
            <rect x="24" y="48" width="9" height="28" rx="4" fill={zoneColor((counts.biceps ?? 0) + (counts.triceps ?? 0))} />
            <rect x="87" y="48" width="9" height="28" rx="4" fill={zoneColor((counts.biceps ?? 0) + (counts.triceps ?? 0))} />
            {/* Quads / Glutes */}
            <rect x="43" y="84" width="15" height="34" rx="6" fill={zoneColor(counts.quads ?? 0)} />
            <rect x="62" y="84" width="15" height="34" rx="6" fill={zoneColor(counts.quads ?? 0)} />
            {/* Hamstrings outer strip */}
            <rect x="40" y="92" width="3" height="22" rx="1.5" fill={zoneColor(counts.hamstrings ?? 0)} />
            <rect x="77" y="92" width="3" height="22" rx="1.5" fill={zoneColor(counts.hamstrings ?? 0)} />
            {/* Calves */}
            <rect x="44" y="122" width="12" height="22" rx="5" fill={zoneColor(counts.calves ?? 0)} />
            <rect x="64" y="122" width="12" height="22" rx="5" fill={zoneColor(counts.calves ?? 0)} />
          </svg>
        </div>

        {/* Bars */}
        <div className="space-y-2.5">
          {rows.length === 0 ? (
            <p className="text-xs text-ink-muted py-4">
              Log strength sets to illuminate your muscle recovery map.
            </p>
          ) : (
            rows.map((row) => (
              <div key={row.muscle} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-ink">
                    {MUSCLE_LABELS[row.muscle] ?? row.muscle}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                      {row.sets} sets
                    </span>
                    <Badge variant="muted" className="text-[9px] py-0 px-1.5">
                      {row.sets >= 12 ? 'High' : row.sets >= 6 ? 'Optimal' : 'Light'}
                    </Badge>
                  </div>
                </div>
                <div className="h-2 w-full rounded-full bg-surface-elevated overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${row.pct}%`, backgroundColor: row.color }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </Card>
  );
}
