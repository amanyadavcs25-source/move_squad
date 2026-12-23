'use client';

import { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { SEED_WEEKLY_HISTORY } from '@/lib/data/seedData';
import { useAppStore } from '@/lib/store/useAppStore';
import { Card } from '@/components/ui/Card';
import { formatVolume } from '@/lib/utils/format';
import { cn } from '@/lib/utils/cn';

type MetricMode = 'volume' | 'workouts' | 'distance';

export function TrendCharts() {
  const [metric, setMetric] = useState<MetricMode>('volume');
  const [activeIdx, setActiveIdx] = useState<number>(SEED_WEEKLY_HISTORY.length - 1);

  const unit = useAppStore((s) => s.getCurrentProfile().preferred_unit);
  const workouts = useAppStore((s) => s.workouts);
  const currentUserId = useAppStore((s) => s.currentUserId);

  // Combine historical 5 weeks + live "This" week delta from store
  const series = useMemo(() => {
    const myVol = workouts
      .filter((w) => w.user_id === currentUserId)
      .reduce((acc, w) => acc + w.total_volume_kg, 0);
    const myCount = workouts.filter((w) => w.user_id === currentUserId).length;
    const myDistKm =
      workouts
        .filter((w) => w.user_id === currentUserId)
        .reduce((acc, w) => acc + w.distance_meters, 0) / 1000;

    return SEED_WEEKLY_HISTORY.map((pt, i) => {
      if (i === SEED_WEEKLY_HISTORY.length - 1) {
        return {
          ...pt,
          volume_kg: Math.max(pt.volume_kg, myVol + 19020),
          workouts: Math.max(pt.workouts, myCount + 3),
          distance_km: Math.round((pt.distance_km + myDistKm) * 10) / 10,
        };
      }
      return pt;
    });
  }, [workouts, currentUserId]);

  const values = series.map((s) =>
    metric === 'volume' ? s.volume_kg : metric === 'workouts' ? s.workouts : s.distance_km
  );
  const maxVal = Math.max(1, ...values);
  const avgVal = values.reduce((a, b) => a + b, 0) / Math.max(1, values.length);
  const selectedVal = values[activeIdx] ?? values[values.length - 1];

  const formatVal = (val: number) => {
    if (metric === 'volume') return formatVolume(val, unit);
    if (metric === 'workouts') return `${Math.round(val)} sessions`;
    if (unit === 'imperial') return `${(val * 0.621371).toFixed(1)} mi`;
    return `${val.toFixed(1)} km`;
  };

  return (
    <Card className="p-4 space-y-4">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div>
          <h2 className="text-sm font-extrabold text-ink flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-accent" />
            6-Week Performance Trends
          </h2>
          <p className="text-[11px] text-ink-muted mt-0.5">
            Tap any bar to inspect • Avg: {formatVal(avgVal)}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-line bg-canvas p-0.5">
          {(
            [
              { id: 'volume', label: 'Volume' },
              { id: 'workouts', label: 'Freq' },
              { id: 'distance', label: 'Dist' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              onClick={() => setMetric(m.id)}
              className={cn(
                'rounded-md px-2.5 py-1 text-[10px] font-bold transition-colors',
                metric === m.id
                  ? 'bg-surface-elevated text-ink border border-line'
                  : 'text-ink-muted hover:text-ink'
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Selected Bar Readout */}
      <div className="flex items-baseline justify-between rounded-xl border border-line bg-surface-elevated/50 px-3.5 py-2.5">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
            {series[activeIdx]?.week_label} Week
          </span>
          <p className="text-xl font-black tabular-nums text-ink">
            {formatVal(selectedVal)}
          </p>
        </div>
        <span
          className={cn(
            'rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums',
            selectedVal >= avgVal
              ? 'bg-emerald-500/15 text-emerald-400'
              : 'bg-surface-elevated text-ink-muted'
          )}
        >
          {selectedVal >= avgVal ? '+' : ''}
          {Math.round(((selectedVal - avgVal) / Math.max(1, avgVal)) * 100)}% vs avg
        </span>
      </div>

      {/* Interactive Bar Chart */}
      <div className="relative pt-2">
        {/* Average dashed line */}
        <div
          className="absolute left-0 right-0 border-t border-dashed border-ink-muted/35 pointer-events-none"
          style={{
            bottom: `${28 + Math.round((avgVal / maxVal) * 104)}px`,
          }}
        />

        <div className="grid grid-cols-6 gap-2 items-end h-[132px]">
          {series.map((pt, idx) => {
            const val = values[idx];
            const barPx = Math.max(12, Math.round((val / maxVal) * 104));
            const isSelected = idx === activeIdx;
            const isPeak = val === maxVal;

            return (
              <button
                key={pt.week_label}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className="flex flex-col items-center justify-end h-full gap-1.5 group focus:outline-none"
              >
                <div
                  className={cn(
                    'w-full max-w-[38px] rounded-t-lg transition-all duration-300',
                    isSelected
                      ? 'bg-accent shadow-glow'
                      : isPeak
                      ? 'bg-pr/75 group-hover:bg-pr'
                      : 'bg-surface-elevated border border-line group-hover:bg-ink-muted/30'
                  )}
                  style={{ height: `${barPx}px` }}
                />
                <span
                  className={cn(
                    'text-[10px] font-bold',
                    isSelected ? 'text-accent' : 'text-ink-muted'
                  )}
                >
                  {pt.week_label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
