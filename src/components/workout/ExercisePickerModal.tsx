'use client';

import { useMemo, useState } from 'react';
import { Search, Plus, X, Dumbbell } from 'lucide-react';
import { useAppStore } from '@/lib/store/useAppStore';
import type { EquipmentType, MuscleGroup } from '@/types/database';
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '@/lib/utils/fitness';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

const MUSCLES: (MuscleGroup | 'all')[] = [
  'all',
  'chest',
  'back',
  'shoulders',
  'quads',
  'hamstrings',
  'glutes',
  'biceps',
  'triceps',
  'core',
  'calves',
  'forearms',
];

const EQUIPMENTS: (EquipmentType | 'all')[] = [
  'all',
  'barbell',
  'dumbbell',
  'cable',
  'machine',
  'bodyweight',
  'ez_bar',
];

export function ExercisePickerModal({
  open,
  onClose,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (exerciseId: string) => void;
}) {
  const exercises = useAppStore((s) => s.exercises);
  const addCustomExercise = useAppStore((s) => s.addCustomExercise);

  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | 'all'>('all');
  const [equipment, setEquipment] = useState<EquipmentType | 'all'>('all');
  const [creating, setCreating] = useState(false);

  const [customName, setCustomName] = useState('');
  const [customMuscle, setCustomMuscle] = useState<MuscleGroup>('chest');
  const [customEquipment, setCustomEquipment] = useState<EquipmentType>('barbell');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (muscle !== 'all' && ex.primary_muscle !== muscle && !ex.secondary_muscles.includes(muscle)) {
        return false;
      }
      if (equipment !== 'all' && ex.equipment !== equipment) return false;
      if (q && !ex.name.toLowerCase().includes(q) && !ex.primary_muscle.includes(q)) return false;
      return true;
    });
  }, [exercises, query, muscle, equipment]);

  if (!open) return null;

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const created = addCustomExercise({
      name: customName,
      primary_muscle: customMuscle,
      secondary_muscles: [],
      equipment: customEquipment,
      is_compound: true,
    });
    setCustomName('');
    setCreating(false);
    onSelect(created.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl border border-line bg-surface shadow-2xl flex flex-col max-h-[86vh]">
        <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
          <h3 className="text-sm font-extrabold text-ink">
            {creating ? 'Create Custom Exercise' : 'Add Exercise'}
          </h3>
          <button
            onClick={() => {
              setCreating(false);
              onClose();
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-elevated hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {creating ? (
          <form onSubmit={handleCreateCustom} className="p-4 space-y-4">
            <div>
              <label className="text-xs font-bold text-ink-secondary block mb-1">
                Exercise Name
              </label>
              <input
                type="text"
                required
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g., Pendlay Row (Paused)"
                className="w-full h-10 rounded-xl border border-line bg-canvas px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent/60"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-ink-secondary block mb-1">
                  Primary Muscle
                </label>
                <select
                  value={customMuscle}
                  onChange={(e) => setCustomMuscle(e.target.value as MuscleGroup)}
                  className="w-full h-10 rounded-xl border border-line bg-canvas px-2.5 text-sm text-ink"
                >
                  {MUSCLES.filter((m) => m !== 'all').map((m) => (
                    <option key={m} value={m}>
                      {MUSCLE_LABELS[m]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-ink-secondary block mb-1">
                  Equipment
                </label>
                <select
                  value={customEquipment}
                  onChange={(e) => setCustomEquipment(e.target.value as EquipmentType)}
                  className="w-full h-10 rounded-xl border border-line bg-canvas px-2.5 text-sm text-ink"
                >
                  {EQUIPMENTS.filter((eq) => eq !== 'all').map((eq) => (
                    <option key={eq} value={eq}>
                      {EQUIPMENT_LABELS[eq]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <Button variant="secondary" className="flex-1" onClick={() => setCreating(false)}>
                Back
              </Button>
              <Button variant="primary" type="submit" className="flex-1">
                <Plus className="h-4 w-4" />
                Save & Add
              </Button>
            </div>
          </form>
        ) : (
          <>
            <div className="p-3 space-y-2.5 border-b border-line">
              <div className="relative">
                <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search exercises (bench, squat, cable...)"
                  className="w-full h-10 rounded-xl border border-line bg-canvas pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-accent/60"
                />
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {MUSCLES.map((m) => (
                  <button
                    key={m}
                    onClick={() => setMuscle(m)}
                    className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      muscle === m
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-line bg-canvas text-ink-muted hover:text-ink'
                    }`}
                  >
                    {m === 'all' ? 'All Muscles' : MUSCLE_LABELS[m]}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2">
                <select
                  value={equipment}
                  onChange={(e) => setEquipment(e.target.value as EquipmentType | 'all')}
                  className="h-8 rounded-lg border border-line bg-canvas px-2 text-xs font-medium text-ink"
                >
                  {EQUIPMENTS.map((eq) => (
                    <option key={eq} value={eq}>
                      {eq === 'all' ? 'All Equipment' : EQUIPMENT_LABELS[eq]}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => setCreating(true)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-accent hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Custom Exercise
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-line">
              {filtered.length === 0 ? (
                <div className="p-8 text-center">
                  <Dumbbell className="mx-auto h-7 w-7 text-ink-muted" />
                  <p className="mt-2 text-sm font-semibold text-ink">No matches found</p>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-3"
                    onClick={() => {
                      setCustomName(query);
                      setCreating(true);
                    }}
                  >
                    Create &ldquo;{query || 'Custom Exercise'}&rdquo;
                  </Button>
                </div>
              ) : (
                filtered.map((ex) => (
                  <button
                    key={ex.id}
                    onClick={() => {
                      onSelect(ex.id);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface-elevated/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-ink truncate">{ex.name}</p>
                      <div className="mt-1 flex items-center gap-1.5">
                        <Badge variant="default">{MUSCLE_LABELS[ex.primary_muscle]}</Badge>
                        <Badge variant="muted">{EQUIPMENT_LABELS[ex.equipment]}</Badge>
                        {ex.is_custom && <Badge variant="accent">Custom</Badge>}
                      </div>
                    </div>
                    <Plus className="h-4 w-4 text-accent shrink-0" />
                  </button>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
