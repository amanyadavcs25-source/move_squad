'use client';

import { useState } from 'react';
import { X, Trophy } from 'lucide-react';
import type { Challenge } from '@/types/database';
import { useAppStore } from '@/lib/store/useAppStore';
import { Button } from '@/components/ui/Button';

export function CreateChallengeModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const createChallenge = useAppStore((s) => s.createChallenge);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [metric, setMetric] = useState<Challenge['metric']>('total_volume_kg');
  const [targetValue, setTargetValue] = useState('25000');
  const [color, setColor] = useState('#B9F36B');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(targetValue);
    if (!title.trim() || !Number.isFinite(numeric) || numeric <= 0) return;

    const endOfMonth = new Date();
    endOfMonth.setMonth(endOfMonth.getMonth() + 1);

    createChallenge({
      title,
      description,
      metric,
      target_value: numeric,
      badge_color: color,
      ends_at: endOfMonth.toISOString(),
    });
    setTitle('');
    setDescription('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-2xl border border-line bg-surface shadow-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-black text-ink flex items-center gap-2">
            <Trophy className="h-4 w-4 text-pr" />
            New Monthly Challenge
          </h3>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-elevated"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-ink-secondary mb-1">
              Challenge Title
            </label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., January 100k Tonnage"
              className="w-full h-10 rounded-xl border border-line bg-canvas px-3 text-sm text-ink"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-ink-secondary mb-1">
                Metric
              </label>
              <select
                value={metric}
                onChange={(e) => setMetric(e.target.value as Challenge['metric'])}
                className="w-full h-10 rounded-xl border border-line bg-canvas px-2.5 text-xs font-semibold text-ink"
              >
                <option value="total_volume_kg">Total Volume (kg)</option>
                <option value="workout_count">Workout Count</option>
                <option value="total_sets">Working Sets</option>
                <option value="distance_km">Distance (km)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-ink-secondary mb-1">
                Target Goal
              </label>
              <input
                required
                type="number"
                min={1}
                step="any"
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                className="w-full h-10 rounded-xl border border-line bg-canvas px-3 font-mono text-sm font-bold text-ink"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-ink-secondary mb-1">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short motivation line..."
              className="w-full h-10 rounded-xl border border-line bg-canvas px-3 text-sm text-ink"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-ink-secondary">Badge Color:</span>
            {['#B9F36B', '#F5F5F2', '#777C86', '#38BDF8', '#A855F7'].map((swatch) => (
              <button
                key={swatch}
                type="button"
                onClick={() => setColor(swatch)}
                className={`h-6 w-6 rounded-full border-2 ${
                  color === swatch ? 'border-white scale-110' : 'border-transparent'
                }`}
                style={{ backgroundColor: swatch }}
              />
            ))}
          </div>

          <div className="flex gap-2 pt-1">
            <Button variant="secondary" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" className="flex-1">
              Create Challenge
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
