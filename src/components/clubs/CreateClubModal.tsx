'use client';

import { useState } from 'react';
import { X, Users } from 'lucide-react';
import type { WorkoutType } from '@/types/database';
import { useAppStore } from '@/lib/store/useAppStore';
import { Button } from '@/components/ui/Button';

export function CreateClubModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const createClub = useAppStore((s) => s.createClub);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [sport, setSport] = useState<WorkoutType>('strength');
  const [isPrivate, setIsPrivate] = useState(false);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createClub({ name, description, primary_sport: sport, location, is_private: isPrivate });
    setName('');
    setDescription('');
    setLocation('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-2xl border border-line bg-surface shadow-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-black text-ink flex items-center gap-2">
            <Users className="h-4 w-4 text-accent" />
            Create Club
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
              Club Name
            </label>
            <input
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Austin Barbell Crew"
              className="w-full h-10 rounded-xl border border-line bg-canvas px-3 text-sm text-ink"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-ink-secondary mb-1">
                Primary Focus
              </label>
              <select
                value={sport}
                onChange={(e) => setSport(e.target.value as WorkoutType)}
                className="w-full h-10 rounded-xl border border-line bg-canvas px-2.5 text-xs font-semibold text-ink"
              >
                <option value="strength">Strength</option>
                <option value="hybrid">Hybrid</option>
                <option value="run">Running</option>
                <option value="cycle">Cycling</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-ink-secondary mb-1">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City or Global"
                className="w-full h-10 rounded-xl border border-line bg-canvas px-3 text-sm text-ink"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-ink-secondary mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Who is this crew for? Weekly meetups, split goals..."
              className="w-full rounded-xl border border-line bg-canvas p-3 text-sm text-ink resize-none"
            />
          </div>

          <label className="flex items-center justify-between rounded-xl border border-line bg-canvas p-3 text-xs">
            <span className="font-semibold text-ink">Private invite-only club</span>
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={(e) => setIsPrivate(e.target.checked)}
              className="h-4 w-4 accent-[#B9F36B]"
            />
          </label>

          <div className="flex gap-2 pt-1">
            <Button variant="secondary" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" className="flex-1">
              Launch Club
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
