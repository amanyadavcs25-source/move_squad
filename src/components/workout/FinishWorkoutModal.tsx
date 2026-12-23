'use client';

import { useState } from 'react';
import { X, Trophy, Globe, Users, Lock, CheckCircle2 } from 'lucide-react';
import type { WorkoutVisibility } from '@/types/database';
import { Button } from '@/components/ui/Button';
import { formatDuration, formatVolume } from '@/lib/utils/format';
import { useAppStore } from '@/lib/store/useAppStore';
import { cn } from '@/lib/utils/cn';

const VISIBILITY_OPTIONS: {
  id: WorkoutVisibility;
  label: string;
  desc: string;
  icon: React.ElementType;
}[] = [
  { id: 'public', label: 'Public', desc: 'Visible on Explore & Clubs', icon: Globe },
  { id: 'followers', label: 'Followers', desc: 'Only athletes following you', icon: Users },
  { id: 'private', label: 'Private', desc: 'Visible only to you', icon: Lock },
];

export function FinishWorkoutModal({
  open,
  onClose,
  onConfirm,
  initialTitle,
  initialVisibility,
  durationSeconds,
  totalVolumeKg,
  totalSets,
  prCount,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (title: string, caption: string, visibility: WorkoutVisibility) => void;
  initialTitle: string;
  initialVisibility: WorkoutVisibility;
  durationSeconds: number;
  totalVolumeKg: number;
  totalSets: number;
  prCount: number;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [caption, setCaption] = useState('');
  const [visibility, setVisibility] = useState<WorkoutVisibility>(initialVisibility);
  const unit = useAppStore((s) => s.getCurrentProfile().preferred_unit);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl border border-line bg-surface shadow-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-black text-ink">Save Session</h3>
            <p className="text-xs text-ink-muted">Review your stats & publish to feed</p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-elevated"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-4 gap-2 rounded-xl border border-line bg-surface-elevated/60 p-3 text-center">
          <div>
            <p className="text-[10px] font-bold uppercase text-ink-muted">Volume</p>
            <p className="text-sm font-black tabular-nums text-ink mt-0.5">
              {formatVolume(totalVolumeKg, unit)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-ink-muted">Sets</p>
            <p className="text-sm font-black tabular-nums text-ink mt-0.5">{totalSets}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-ink-muted">Time</p>
            <p className="text-sm font-black tabular-nums text-ink mt-0.5">
              {formatDuration(durationSeconds)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-ink-muted">PRs</p>
            <p className="text-sm font-black tabular-nums text-pr mt-0.5 inline-flex items-center justify-center gap-0.5">
              <Trophy className="h-3 w-3" />
              {prCount}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-ink-secondary mb-1">
              Session Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Heavy Push A"
              className="w-full h-10 rounded-xl border border-line bg-canvas px-3 text-sm font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-accent/60"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-ink-secondary mb-1">
              Session Notes / Caption
            </label>
            <textarea
              rows={3}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="How did the weights move? Energy, sleep, cues..."
              className="w-full rounded-xl border border-line bg-canvas p-3 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-accent/60 resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-ink-secondary mb-1.5">
              Visibility
            </label>
            <div className="grid grid-cols-3 gap-2">
              {VISIBILITY_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = visibility === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setVisibility(opt.id)}
                    className={cn(
                      'rounded-xl border p-2.5 text-left transition-all',
                      active
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-line bg-canvas text-ink-secondary hover:text-ink'
                    )}
                  >
                    <Icon className="h-4 w-4 mb-1" />
                    <p className="text-xs font-bold leading-none">{opt.label}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Keep Lifting
          </Button>
          <Button
            variant="primary"
            className="flex-1"
            onClick={() => onConfirm(title, caption, visibility)}
          >
            <CheckCircle2 className="h-4 w-4" />
            Save Workout
          </Button>
        </div>
      </div>
    </div>
  );
}
