'use client';

import { useMemo, useState } from 'react';
import { TrendingUp, Trophy } from 'lucide-react';
import { SEED_EXERCISE_HISTORY } from '@/lib/data/seedData';
import { useAppStore } from '@/lib/store/useAppStore';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { formatWeight } from '@/lib/utils/format';
import { cn } from '@/lib/utils/cn';

const TRACKED_KEYS = Object.keys(SEED_EXERCISE_HISTORY);

export function ExerciseProgressionChart() {
  const [exerciseId, setExerciseId] = useState<string>('ex_bench');
  const [mode, setMode] = useState<'e1rm' | 'max'>('e1rm');

  const exercises = useAppStore((s) => s.exercises);
  const unit = useAppStore((s) => s.getCurrentProfile().preferred_unit);
  const workouts = useAppStore((s) => s.workouts);
  const currentUserId = useAppStore((s) => s.currentUserId);

  const points = useMemo(() => {
    const base = [...(SEED_EXERCISE_HISTORY[exerciseId] ?? [])];
    // Append any new live session for this lift if newer than seed
    const recentWorkouts = workouts.filter(
      (w) =>
        w.user_id === currentUserId &&
        w.exercises.some((we) => we.exercise_id === exerciseId)
    );
    if (recentWorkouts.length > 0 && base.length > 0) {
      const latestWe = recentWorkouts[0].exercises.find(
        (we) => we.exercise_id === exerciseId
      );
      if (latestWe) {
        const bestE1rm = Math.max(...latestWe.sets.map((s) => s.estimated_1rm_kg));
        const bestWt = Math.max(...latestWe.sets.map((s) => s.weight_kg));
        if (bestE1rm > base[base.length - 1].e1rm_kg) {
          base.push({
            date_label: 'Latest',
            max_weight_kg: bestWt,
            e1rm_kg: Math.round(bestE1rm * 10) / 10,
          });
        }
      }
    }
    return base;
  }, [exerciseId, workouts, currentUserId]);

  const geom = useMemo(() => {
    if (points.length < 2) return null;
    const vals = points.map((p) => (mode === 'e1rm' ? p.e1rm_kg : p.max_weight_kg));
    const minV = Math.min(...vals);
    const maxV = Math.max(...vals);
    const padV = Math.max(2.5, (maxV - minV) * 0.25);
    const lo = minV - padV;
    const hi = maxV + padV;
    const w = 380;
    const h = 128;

    const coords = vals.map((v, i) => ({
      x: 22 + (i / Math.max(1, vals.length - 1)) * (w - 44),
      y: h - 22 - ((v - lo) / Math.max(1, hi - lo)) * (h - 38),
      val: v,
      label: points[i].date_label,
    }));

    const linePath = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${
      h - 18
    } L ${coords[0].x.toFixed(1)} ${h - 18} Z`;

    return {
      w,
      h,
      coords,
      linePath,
      areaPath,
      first: vals[0],
      last: vals[vals.length - 1],
      best: maxV,
      delta: Math.round((vals[vals.length - 1] - vals[0]) * 10) / 10,
    };
  }, [points, mode]);

  return (
    <Card className="p-4 space-y-3.5">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div>
          <h2 className="text-sm font-extrabold text-ink flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-pr" />
            Exercise Progression
          </h2>
          <p className="text-[11px] text-ink-muted mt-0.5">
            Estimated 1RM (Epley) & peak working load
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-line bg-canvas p-0.5">
          {(
            [
              { id: 'e1rm', label: 'e1RM' },
              { id: 'max', label: 'Max Wt' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={cn(
                'rounded-md px-2.5 py-1 text-[10px] font-bold transition-colors',
                mode === m.id
                  ? 'bg-pr-soft text-pr border border-pr/30'
                  : 'text-ink-muted hover:text-ink'
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <select
        value={exerciseId}
        onChange={(e) => setExerciseId(e.target.value)}
        className="w-full h-9 rounded-xl border border-line bg-canvas px-3 text-xs font-bold text-ink"
      >
        {TRACKED_KEYS.map((id) => {
          const ex = exercises.find((e) => e.id === id);
          return (
            <option key={id} value={id}>
              {ex?.name ?? id}
            </option>
          );
        })}
      </select>

      {geom && (
        <>
          <div className="flex items-center justify-between text-xs">
            <div>
              <span className="text-[10px] font-bold uppercase text-ink-muted block">
                Current Best
              </span>
              <span className="text-lg font-black font-mono tabular-nums text-pr">
                {formatWeight(geom.best, unit)}
              </span>
            </div>
            <Badge variant="success">
              <Trophy className="h-3 w-3" />
              {geom.delta >= 0 ? '+' : ''}
              {formatWeight(geom.delta, unit)}
            </Badge>
          </div>

          <div className="rounded-xl border border-line bg-[#0b0e14] p-2">
            <svg viewBox={`0 0 ${geom.w} ${geom.h}`} className="w-full h-auto block">
              <defs>
                <linearGradient id="e1rm-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F5B942" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#F5B942" stopOpacity="0" />
                </linearGradient>
              </defs>

              <path d={geom.areaPath} fill="url(#e1rm-fill)" />
              <path
                d={geom.linePath}
                fill="none"
                stroke="#F5B942"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {geom.coords.map((c, idx) => (
                <g key={idx}>
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={idx === geom.coords.length - 1 ? 4.5 : 3.2}
                    fill={idx === geom.coords.length - 1 ? '#FF5C1A' : '#F5B942'}
                    stroke="#0b0e14"
                    strokeWidth="1.5"
                  />
                  <text
                    x={c.x}
                    y={geom.h - 4}
                    textAnchor="middle"
                    fontSize="8.5"
                    fill="#94a3b8"
                  >
                    {c.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </>
      )}
    </Card>
  );
}
