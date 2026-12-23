'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Search, Plus } from 'lucide-react';
import { useAppStore } from '@/lib/store/useAppStore';
import type { EquipmentType, MuscleGroup } from '@/types/database';
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '@/lib/utils/fitness';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ExercisePickerModal } from '@/components/workout/ExercisePickerModal';

export default function ExercisesPage() {
  const exercises = useAppStore((s) => s.exercises);
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | 'all'>('all');
  const [equipment, setEquipment] = useState<EquipmentType | 'all'>('all');
  const [modalOpen, setModalOpen] = useState(false);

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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link
            href="/record"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-black tracking-tight text-ink">
              Exercise Library
            </h1>
            <p className="text-xs text-ink-muted">{exercises.length} strength movements</p>
          </div>
        </div>
        <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          Custom
        </Button>
      </div>

      <Card className="p-3 space-y-2.5">
        <div className="relative">
          <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or muscle..."
            className="w-full h-10 rounded-xl border border-line bg-canvas pl-9 pr-3 text-sm text-ink"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select
            value={muscle}
            onChange={(e) => setMuscle(e.target.value as MuscleGroup | 'all')}
            className="h-9 rounded-xl border border-line bg-canvas px-2.5 text-xs font-semibold text-ink"
          >
            <option value="all">All Muscles</option>
            {Object.entries(MUSCLE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select
            value={equipment}
            onChange={(e) => setEquipment(e.target.value as EquipmentType | 'all')}
            className="h-9 rounded-xl border border-line bg-canvas px-2.5 text-xs font-semibold text-ink"
          >
            <option value="all">All Equipment</option>
            {Object.entries(EQUIPMENT_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </Card>

      <div className="space-y-2.5">
        {filtered.map((ex) => (
          <Card key={ex.id} className="p-4 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-extrabold text-ink">{ex.name}</h3>
              {ex.is_custom && <Badge variant="accent">Custom</Badge>}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="default">{MUSCLE_LABELS[ex.primary_muscle]}</Badge>
              <Badge variant="muted">{EQUIPMENT_LABELS[ex.equipment]}</Badge>
              {ex.secondary_muscles.map((sm) => (
                <Badge key={sm} variant="muted">
                  + {MUSCLE_LABELS[sm]}
                </Badge>
              ))}
            </div>
            {ex.instructions && (
              <p className="text-xs leading-relaxed text-ink-secondary pt-1">
                {ex.instructions}
              </p>
            )}
          </Card>
        ))}
      </div>

      <ExercisePickerModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSelect={() => setModalOpen(false)}
      />
    </div>
  );
}
