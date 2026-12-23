'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Check,
  Plus,
  Trash2,
  Trophy,
  Timer,
  Play,
  BookOpen,
  Dumbbell,
  ChevronRight,
} from 'lucide-react';
import { useAppStore } from '@/lib/store/useAppStore';
import type { SetType, WorkoutVisibility } from '@/types/database';
import {
  SET_TYPE_META,
  displayToKg,
  kgToDisplay,
  summarizeWorkoutTotals,
  unitLabel,
} from '@/lib/utils/fitness';
import { formatDuration, formatVolume, formatWeight } from '@/lib/utils/format';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { ExercisePickerModal } from './ExercisePickerModal';
import { FinishWorkoutModal } from './FinishWorkoutModal';
import { RestTimerBar } from './RestTimerBar';
import { cn } from '@/lib/utils/cn';

const SET_TYPE_CYCLE: SetType[] = ['working', 'warmup', 'drop', 'failure'];

export function ActiveWorkoutLogger() {
  const router = useRouter();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [prToast, setPrToast] = useState<string | null>(null);

  const activeWorkout = useAppStore((s) => s.activeWorkout);
  const exercises = useAppStore((s) => s.exercises);
  const routines = useAppStore((s) => s.routines);
  const currentProfile = useAppStore((s) => s.getCurrentProfile());
  const startEmptyWorkout = useAppStore((s) => s.startEmptyWorkout);
  const startWorkoutFromRoutine = useAppStore((s) => s.startWorkoutFromRoutine);
  const discardActiveWorkout = useAppStore((s) => s.discardActiveWorkout);
  const updateActiveWorkoutMeta = useAppStore((s) => s.updateActiveWorkoutMeta);
  const addExerciseToActiveWorkout = useAppStore((s) => s.addExerciseToActiveWorkout);
  const removeExerciseFromActiveWorkout = useAppStore((s) => s.removeExerciseFromActiveWorkout);
  const addSetToActiveExercise = useAppStore((s) => s.addSetToActiveExercise);
  const removeSetFromActiveExercise = useAppStore((s) => s.removeSetFromActiveExercise);
  const updateActiveSet = useAppStore((s) => s.updateActiveSet);
  const finishActiveWorkout = useAppStore((s) => s.finishActiveWorkout);
  const startRestTimer = useAppStore((s) => s.startRestTimer);
  const getPreviousPerformance = useAppStore((s) => s.getPreviousPerformance);

  const unit = currentProfile.preferred_unit;
  const uLabel = unitLabel(unit);

  useEffect(() => {
    if (!activeWorkout) {
      setElapsedSeconds(0);
      return;
    }
    const calc = () =>
      Math.max(
        0,
        Math.floor((Date.now() - new Date(activeWorkout.started_at).getTime()) / 1000)
      );
    setElapsedSeconds(calc());
    const id = setInterval(() => setElapsedSeconds(calc()), 1000);
    return () => clearInterval(id);
  }, [activeWorkout]);

  // Empty Launch Screen — choose quick start or saved split routine
  if (!activeWorkout) {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-ink">
            Record Session
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Offline-first logger — every set auto-saves locally on poor gym Wi-Fi.
          </p>
        </div>

        <Card className="p-5 bg-gradient-to-br from-surface to-accent-soft/40 border-accent/30">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Badge variant="accent">Strength Engine</Badge>
              <h2 className="mt-2 text-lg font-extrabold text-ink">
                Quick Empty Workout
              </h2>
              <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
                Start blank and add exercises on the fly with previous-session references and live PR alerts.
              </p>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground shadow-glow">
              <Dumbbell className="h-5 w-5" />
            </div>
          </div>
          <Button
            variant="primary"
            size="lg"
            className="w-full mt-4"
            onClick={() => startEmptyWorkout('Freestyle Strength Session')}
          >
            <Play className="h-4 w-4 fill-current" />
            Start Empty Workout
          </Button>
        </Card>

        {/* Saved Routines */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink-secondary">
              Your Routines ({routines.length})
            </h2>
            <Link
              href="/routines"
              className="text-xs font-bold text-accent hover:underline inline-flex items-center gap-0.5"
            >
              Manage <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {routines.map((rt) => (
            <Card key={rt.id} className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Badge variant="default">{rt.split_label}</Badge>
                  <span className="text-[11px] text-ink-muted">
                    ~{rt.estimated_minutes} min • {rt.exercises.length} lifts
                  </span>
                </div>
                <h3 className="mt-1.5 text-sm font-extrabold text-ink truncate">
                  {rt.name}
                </h3>
                <p className="mt-0.5 text-xs text-ink-muted truncate">
                  {rt.exercises
                    .slice(0, 3)
                    .map((re) => exercises.find((e) => e.id === re.exercise_id)?.name)
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                className="shrink-0"
                onClick={() => startWorkoutFromRoutine(rt.id)}
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Start
              </Button>
            </Card>
          ))}
        </div>

        {/* Phase 2 Preview Link: Exercise Library */}
        <Card className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-elevated border border-line text-ink-secondary">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-ink">Exercise Library</p>
              <p className="text-xs text-ink-muted">
                Browse {exercises.length}+ lifts or add custom movements
              </p>
            </div>
          </div>
          <Link href="/exercises">
            <Button variant="secondary" size="sm">
              Browse
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  const allSets = activeWorkout.exercises.flatMap((we) => we.sets);
  const totals = summarizeWorkoutTotals(allSets);

  const cycleSetType = (weId: string, setId: string, current: SetType) => {
    const nextIdx = (SET_TYPE_CYCLE.indexOf(current) + 1) % SET_TYPE_CYCLE.length;
    updateActiveSet(weId, setId, { set_type: SET_TYPE_CYCLE[nextIdx] });
  };

  const handleConfirmFinish = (
    title: string,
    caption: string,
    visibility: WorkoutVisibility
  ) => {
    finishActiveWorkout(caption, title, visibility);
    setFinishOpen(false);
    router.push('/');
  };

  return (
    <div className="space-y-4 pb-20">
      {/* PR Celebration Toast */}
      {prToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full border border-pr/60 bg-surface/95 px-4 py-2 text-xs font-extrabold text-pr shadow-2xl backdrop-blur-xl animate-bounce">
          <Trophy className="h-4 w-4" />
          {prToast}
        </div>
      )}

      {/* Active Session Sticky Header */}
      <Card className="p-3.5 sticky top-[60px] z-20 bg-surface/95 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-2">
          <input
            type="text"
            value={activeWorkout.title}
            onChange={(e) => updateActiveWorkoutMeta({ title: e.target.value })}
            className="flex-1 bg-transparent text-base font-black text-ink focus:outline-none truncate"
            aria-label="Workout title"
          />
          <Button
            variant="primary"
            size="sm"
            disabled={totals.total_sets === 0 && allSets.every((s) => !s.is_completed)}
            onClick={() => setFinishOpen(true)}
          >
            Finish
          </Button>
        </div>

        <div className="mt-2.5 flex items-center justify-between text-xs border-t border-line pt-2.5">
          <div className="flex items-center gap-4">
            <div>
              <span className="text-[10px] font-bold uppercase text-ink-muted block">
                Duration
              </span>
              <span className="font-mono font-bold tabular-nums text-ink">
                {formatDuration(elapsedSeconds)}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-ink-muted block">
                Volume
              </span>
              <span className="font-mono font-bold tabular-nums text-ink">
                {formatVolume(totals.total_volume_kg, unit)}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-ink-muted block">
                Sets
              </span>
              <span className="font-mono font-bold tabular-nums text-ink">
                {totals.total_sets}
              </span>
            </div>
          </div>

          <button
            onClick={() => startRestTimer(currentProfile.default_rest_seconds)}
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-elevated px-2.5 py-1.5 text-[11px] font-bold text-ink-secondary hover:text-accent hover:border-accent/40 transition-colors"
            title="Start rest timer"
          >
            <Timer className="h-3.5 w-3.5" />
            Rest
          </button>
        </div>
      </Card>

      {/* Exercise Cards */}
      {activeWorkout.exercises.length === 0 ? (
        <Card className="p-8 text-center border-dashed">
          <Dumbbell className="mx-auto h-8 w-8 text-ink-muted" />
          <p className="mt-2 text-sm font-bold text-ink">No exercises added yet</p>
          <p className="mt-1 text-xs text-ink-muted">
            Tap below to add movements from the library or create a custom exercise.
          </p>
          <Button variant="primary" className="mt-4" onClick={() => setPickerOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Exercise
          </Button>
        </Card>
      ) : (
        activeWorkout.exercises.map((we) => {
          const ex = exercises.find((e) => e.id === we.exercise_id);
          return (
            <Card key={we.id} className="overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-line bg-surface-elevated/40">
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-accent truncate">
                    {ex?.name ?? 'Exercise'}
                  </h3>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    {ex?.primary_muscle} · {ex?.equipment?.replace('_', ' ')}
                  </p>
                </div>
                <button
                  onClick={() => removeExerciseFromActiveWorkout(we.id)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-danger/15 hover:text-danger transition-colors"
                  aria-label="Remove exercise"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {/* Column Header */}
              <div className="grid grid-cols-[40px_1fr_68px_54px_46px_42px] gap-1.5 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-ink-muted border-b border-line/60">
                <span className="text-center">Set</span>
                <span>Previous</span>
                <span className="text-center">{uLabel}</span>
                <span className="text-center">Reps</span>
                <span className="text-center">RPE</span>
                <span className="text-center">✓</span>
              </div>

              {/* Set Rows */}
              <div className="divide-y divide-line/60">
                {we.sets.map((st, setIdx) => {
                  const prev = getPreviousPerformance(we.exercise_id, setIdx);
                  const meta = SET_TYPE_META[st.set_type];
                  const hasPR = st.is_pr_weight || st.is_pr_1rm || st.is_pr_volume;
                  const displayWeight = kgToDisplay(st.weight_kg, unit);

                  return (
                    <div
                      key={st.id}
                      className={cn(
                        'grid grid-cols-[40px_1fr_68px_54px_46px_42px] items-center gap-1.5 px-3 py-2 transition-colors',
                        st.is_completed && 'bg-emerald-500/8'
                      )}
                    >
                      {/* Set Number / Type Cycle Button */}
                      <button
                        onClick={() => cycleSetType(we.id, st.id, st.set_type)}
                        title="Tap to cycle set type: Working / Warm-up / Drop / Failure"
                        className={cn(
                          'h-8 w-full rounded-lg border text-xs font-extrabold tabular-nums flex items-center justify-center',
                          meta.className
                        )}
                      >
                        {meta.short || st.set_number}
                      </button>

                      {/* Previous Session Reference + PR Flag */}
                      <div className="min-w-0 flex flex-col">
                        <span className="text-[11px] font-mono text-ink-muted truncate tabular-nums">
                          {prev
                            ? `${formatWeight(prev.weight_kg, unit)} × ${prev.reps}`
                            : '—'}
                        </span>
                        {hasPR && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-pr leading-none mt-0.5">
                            <Trophy className="h-2.5 w-2.5" />
                            {st.is_pr_weight ? 'WT PR' : st.is_pr_1rm ? '1RM PR' : 'VOL PR'}
                          </span>
                        )}
                      </div>

                      {/* Weight Input */}
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        value={displayWeight || ''}
                        onChange={(e) => {
                          const raw = parseFloat(e.target.value);
                          const kg = Number.isFinite(raw) && raw >= 0 ? displayToKg(raw, unit) : 0;
                          updateActiveSet(we.id, st.id, { weight_kg: kg });
                        }}
                        className="h-9 w-full rounded-lg border border-line bg-canvas text-center font-mono text-xs font-bold tabular-nums text-ink focus:outline-none focus:ring-2 focus:ring-accent/60"
                        aria-label={`Set ${st.set_number} weight`}
                      />

                      {/* Reps Input */}
                      <input
                        type="number"
                        inputMode="numeric"
                        value={st.reps || ''}
                        onChange={(e) => {
                          const raw = parseInt(e.target.value, 10);
                          updateActiveSet(we.id, st.id, {
                            reps: Number.isFinite(raw) && raw >= 0 ? raw : 0,
                          });
                        }}
                        className="h-9 w-full rounded-lg border border-line bg-canvas text-center font-mono text-xs font-bold tabular-nums text-ink focus:outline-none focus:ring-2 focus:ring-accent/60"
                        aria-label={`Set ${st.set_number} reps`}
                      />

                      {/* RPE Input */}
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        min="5"
                        max="10"
                        value={st.rpe ?? ''}
                        placeholder="—"
                        onChange={(e) => {
                          const raw = parseFloat(e.target.value);
                          updateActiveSet(we.id, st.id, {
                            rpe:
                              Number.isFinite(raw) && raw >= 5 && raw <= 10
                                ? raw
                                : null,
                          });
                        }}
                        className="h-9 w-full rounded-lg border border-line bg-canvas text-center font-mono text-xs font-semibold tabular-nums text-ink-secondary focus:outline-none focus:ring-2 focus:ring-accent/60"
                        aria-label={`Set ${st.set_number} RPE`}
                      />

                      {/* One-Tap Complete Checkmark */}
                      <button
                        onClick={() => {
                          const res = updateActiveSet(we.id, st.id, {
                            is_completed: !st.is_completed,
                          });
                          if (res.triggeredPR) {
                            setPrToast(`New PR on ${ex?.name ?? 'Lift'}!`);
                            setTimeout(() => setPrToast(null), 2600);
                          }
                        }}
                        className={cn(
                          'h-9 w-full rounded-lg border flex items-center justify-center transition-all active:scale-90',
                          st.is_completed
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : 'bg-surface-elevated border-line text-ink-muted hover:border-ink-muted'
                        )}
                        aria-label={`Complete set ${st.set_number}`}
                      >
                        <Check className="h-4 w-4 stroke-[3]" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Add / Remove Set Footer */}
              <div className="flex items-center gap-2 p-2.5 border-t border-line bg-surface-elevated/25">
                <button
                  onClick={() => addSetToActiveExercise(we.id)}
                  className="flex-1 h-8 rounded-lg bg-surface-elevated border border-line text-xs font-bold text-ink hover:border-ink-muted/50 inline-flex items-center justify-center gap-1 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Set
                </button>
                {we.sets.length > 1 && (
                  <button
                    onClick={() =>
                      removeSetFromActiveExercise(we.id, we.sets[we.sets.length - 1].id)
                    }
                    className="h-8 px-2.5 rounded-lg border border-line text-[11px] font-semibold text-ink-muted hover:text-danger hover:border-danger/30 transition-colors"
                  >
                    Remove
                  </button>
                )}
              </div>
            </Card>
          );
        })
      )}

      {/* Session Controls */}
      <div className="flex flex-col gap-2 pt-1">
        <Button variant="secondary" size="lg" onClick={() => setPickerOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Exercise
        </Button>
        <Button
          variant="danger"
          size="md"
          onClick={() => {
            if (confirm('Discard this active workout session?')) {
              discardActiveWorkout();
            }
          }}
        >
          Discard Workout
        </Button>
      </div>

      <ExercisePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(exerciseId) => addExerciseToActiveWorkout(exerciseId)}
      />

      <FinishWorkoutModal
        open={finishOpen}
        onClose={() => setFinishOpen(false)}
        onConfirm={handleConfirmFinish}
        initialTitle={activeWorkout.title}
        initialVisibility={activeWorkout.visibility}
        durationSeconds={elapsedSeconds}
        totalVolumeKg={totals.total_volume_kg}
        totalSets={totals.total_sets}
        prCount={totals.pr_count}
      />

      <RestTimerBar />
    </div>
  );
}
