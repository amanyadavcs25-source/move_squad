'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, Play, ArrowLeft, Layers } from 'lucide-react';
import Link from 'next/link';
import { useAppStore } from '@/lib/store/useAppStore';
import type { RoutineExercise, WorkoutVisibility } from '@/types/database';
import { generateId, MUSCLE_LABELS } from '@/lib/utils/fitness';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ExercisePickerModal } from './ExercisePickerModal';

export function RoutineBuilder() {
  const router = useRouter();
  const routines = useAppStore((s) => s.routines);
  const exercises = useAppStore((s) => s.exercises);
  const saveRoutine = useAppStore((s) => s.saveRoutine);
  const deleteRoutine = useAppStore((s) => s.deleteRoutine);
  const startWorkoutFromRoutine = useAppStore((s) => s.startWorkoutFromRoutine);

  const [creating, setCreating] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const [name, setName] = useState('');
  const [splitLabel, setSplitLabel] = useState('Upper');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<WorkoutVisibility>('public');
  const [draftExercises, setDraftExercises] = useState<RoutineExercise[]>([]);

  const handleAddExercise = (exerciseId: string) => {
    setDraftExercises((prev) => [
      ...prev,
      {
        id: generateId('re'),
        exercise_id: exerciseId,
        order_index: prev.length,
        target_sets: 3,
        target_reps_min: 8,
        target_reps_max: 12,
        target_rpe: 8.5,
        rest_seconds: 120,
      },
    ]);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || draftExercises.length === 0) return;

    saveRoutine({
      name: name.trim(),
      split_label: splitLabel.trim() || 'Custom',
      description: description.trim(),
      estimated_minutes: Math.max(25, draftExercises.length * 14),
      visibility,
      exercises: draftExercises.map((ex, idx) => ({ ...ex, order_index: idx })),
    });

    setName('');
    setDescription('');
    setDraftExercises([]);
    setCreating(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link
            href="/record"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-black tracking-tight text-ink">
              Routines & Splits
            </h1>
            <p className="text-xs text-ink-muted">Build reusable workout templates</p>
          </div>
        </div>
        <Button
          variant={creating ? 'secondary' : 'primary'}
          size="sm"
          onClick={() => setCreating(!creating)}
        >
          {creating ? 'Cancel' : (
            <>
              <Plus className="h-3.5 w-3.5" />
              New Split
            </>
          )}
        </Button>
      </div>

      {creating && (
        <Card className="p-4">
          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block text-[11px] font-bold text-ink-secondary mb-1">
                  Routine Name
                </label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Pull Day B — Lats"
                  className="w-full h-10 rounded-xl border border-line bg-canvas px-3 text-sm text-ink"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-ink-secondary mb-1">
                  Split Tag
                </label>
                <input
                  type="text"
                  value={splitLabel}
                  onChange={(e) => setSplitLabel(e.target.value)}
                  placeholder="Push/Pull"
                  className="w-full h-10 rounded-xl border border-line bg-canvas px-3 text-sm text-ink"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-ink-secondary mb-1">
                Notes / Focus
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Strength progression notes..."
                className="w-full h-10 rounded-xl border border-line bg-canvas px-3 text-sm text-ink"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-ink-secondary">
                  Exercises ({draftExercises.length})
                </span>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as WorkoutVisibility)}
                  className="h-7 rounded-lg border border-line bg-canvas px-2 text-[11px] font-semibold text-ink-secondary"
                >
                  <option value="public">Public</option>
                  <option value="followers">Followers</option>
                  <option value="private">Private</option>
                </select>
              </div>

              {draftExercises.map((re, idx) => {
                const ex = exercises.find((e) => e.id === re.exercise_id);
                return (
                  <div
                    key={re.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-line bg-canvas p-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-ink truncate">
                        {idx + 1}. {ex?.name}
                      </p>
                      <p className="text-[10px] text-ink-muted">
                        {ex ? MUSCLE_LABELS[ex.primary_muscle] : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={re.target_sets}
                        onChange={(e) =>
                          setDraftExercises((prev) =>
                            prev.map((item) =>
                              item.id === re.id
                                ? { ...item, target_sets: Number(e.target.value) || 3 }
                                : item
                            )
                          )
                        }
                        className="h-7 w-12 rounded-lg border border-line bg-surface text-center text-xs font-bold text-ink"
                        title="Target sets"
                      />
                      <span className="text-[10px] text-ink-muted">sets</span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftExercises((prev) => prev.filter((item) => item.id !== re.id))
                        }
                        className="p-1 text-ink-muted hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}

              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={() => setPickerOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Exercise to Template
              </Button>
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              disabled={!name.trim() || draftExercises.length === 0}
            >
              Save Routine Template
            </Button>
          </form>
        </Card>
      )}

      {/* Routine List */}
      <div className="space-y-3">
        {routines.map((rt) => (
          <Card key={rt.id} className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Badge variant="accent">{rt.split_label}</Badge>
                  <Badge variant="muted">{rt.visibility}</Badge>
                  <span className="text-[11px] text-ink-muted">
                    {rt.times_performed}× logged
                  </span>
                </div>
                <h3 className="mt-1.5 text-base font-extrabold text-ink">{rt.name}</h3>
                {rt.description && (
                  <p className="mt-0.5 text-xs text-ink-secondary">{rt.description}</p>
                )}
              </div>
              <button
                onClick={() => deleteRoutine(rt.id)}
                className="p-1.5 rounded-lg text-ink-muted hover:text-danger hover:bg-danger/10"
                aria-label="Delete routine"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1">
              {rt.exercises.map((re) => {
                const ex = exercises.find((e) => e.id === re.exercise_id);
                return (
                  <div
                    key={re.id}
                    className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-canvas border border-line/70"
                  >
                    <span className="font-semibold text-ink truncate">
                      {ex?.name ?? 'Exercise'}
                    </span>
                    <span className="font-mono text-[11px] text-ink-muted shrink-0">
                      {re.target_sets} × {re.target_reps_min}–{re.target_reps_max}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
                <Layers className="h-3.5 w-3.5" />~{rt.estimated_minutes} min
              </span>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  startWorkoutFromRoutine(rt.id);
                  router.push('/record');
                }}
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Start Session
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <ExercisePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={handleAddExercise}
      />
    </div>
  );
}
