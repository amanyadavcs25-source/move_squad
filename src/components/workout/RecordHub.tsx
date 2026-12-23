'use client';

import { useState } from 'react';
import { Dumbbell, Navigation } from 'lucide-react';
import { useAppStore } from '@/lib/store/useAppStore';
import { ActiveWorkoutLogger } from './ActiveWorkoutLogger';
import { CardioRecorder } from '@/components/cardio/CardioRecorder';
import { cn } from '@/lib/utils/cn';

export function RecordHub() {
  const activeWorkout = useAppStore((s) => s.activeWorkout);
  const [mode, setMode] = useState<'strength' | 'cardio'>('strength');

  // If a strength workout is already in progress, keep the athlete straight inside their logger
  const effectiveMode = activeWorkout ? 'strength' : mode;

  return (
    <div className="space-y-4">
      {!activeWorkout && (
        <div className="flex items-center gap-1 rounded-xl border border-line bg-surface p-1">
          <button
            type="button"
            onClick={() => setMode('strength')}
            className={cn(
              'flex-1 inline-flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-extrabold transition-all',
              effectiveMode === 'strength'
                ? 'bg-accent text-accent-foreground shadow-sm'
                : 'text-ink-muted hover:text-ink'
            )}
          >
            <Dumbbell className="h-4 w-4" />
            Strength
          </button>
          <button
            type="button"
            onClick={() => setMode('cardio')}
            className={cn(
              'flex-1 inline-flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-extrabold transition-all',
              effectiveMode === 'cardio'
                ? 'bg-accent text-accent-foreground shadow-sm'
                : 'text-ink-muted hover:text-ink'
            )}
          >
            <Navigation className="h-4 w-4" />
            Cardio / GPS
          </button>
        </div>
      )}

      {effectiveMode === 'strength' ? <ActiveWorkoutLogger /> : <CardioRecorder />}
    </div>
  );
}
