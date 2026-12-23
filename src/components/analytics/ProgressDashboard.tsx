'use client';

import { useMemo } from 'react';
import { useAppStore } from '@/lib/store/useAppStore';
import { Card } from '@/components/ui/Card';
import { formatVolume } from '@/lib/utils/format';
import { formatDistance } from '@/lib/utils/geo';
import { TrendCharts } from './TrendCharts';
import { ExerciseProgressionChart } from './ExerciseProgressionChart';
import { MuscleSplitCard } from './MuscleSplitCard';
import { PrivateBodyMetricsCard } from './PrivateBodyMetricsCard';

export function ProgressDashboard() {
  const workouts = useAppStore((s) => s.workouts);
  const personalRecords = useAppStore((s) => s.personalRecords);
  const profile = useAppStore((s) => s.getCurrentProfile());

  const unit = profile.preferred_unit;
  const myWorkouts = useMemo(
    () => workouts.filter((w) => w.user_id === profile.id),
    [workouts, profile.id]
  );

  const totalVolume = useMemo(
    () => myWorkouts.reduce((acc, w) => acc + w.total_volume_kg, 0),
    [myWorkouts]
  );
  const totalDistance = useMemo(
    () => myWorkouts.reduce((acc, w) => acc + w.distance_meters, 0),
    [myWorkouts]
  );
  const prCount = useMemo(
    () => personalRecords.filter((pr) => pr.user_id === profile.id).length,
    [personalRecords, profile.id]
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-ink">
          Progress & Analytics
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Performance trends, muscle recovery balance, Epley 1RM graphs, and private body metrics.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <Card className="p-3">
          <p className="text-[10px] font-bold uppercase text-ink-muted">Volume</p>
          <p className="mt-0.5 text-base font-black tabular-nums text-ink truncate">
            {formatVolume(totalVolume, unit)}
          </p>
        </Card>
        <Card className="p-3">
          <p className="text-[10px] font-bold uppercase text-ink-muted">Sessions</p>
          <p className="mt-0.5 text-base font-black tabular-nums text-ink">
            {myWorkouts.length}
          </p>
        </Card>
        <Card className="p-3">
          <p className="text-[10px] font-bold uppercase text-ink-muted">Distance</p>
          <p className="mt-0.5 text-base font-black tabular-nums text-ink truncate">
            {formatDistance(totalDistance, unit)}
          </p>
        </Card>
        <Card className="p-3">
          <p className="text-[10px] font-bold uppercase text-ink-muted">Tracked PRs</p>
          <p className="mt-0.5 text-base font-black tabular-nums text-pr">
            {prCount}
          </p>
        </Card>
      </div>

      <TrendCharts />
      <ExerciseProgressionChart />
      <MuscleSplitCard />
      <PrivateBodyMetricsCard />
    </div>
  );
}
