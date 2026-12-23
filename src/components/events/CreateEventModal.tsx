'use client';

import { useState } from 'react';
import { X, Calendar } from 'lucide-react';
import type { WorkoutType } from '@/types/database';
import { useAppStore } from '@/lib/store/useAppStore';
import { Button } from '@/components/ui/Button';

export function CreateEventModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const createEvent = useAppStore((s) => s.createEvent);
  const [title, setTitle] = useState('');
  const [sport, setSport] = useState<WorkoutType>('strength');
  const [venue, setVenue] = useState('');
  const [city, setCity] = useState('');
  const [dateTime, setDateTime] = useState('');
  const [maxSpots, setMaxSpots] = useState('25');
  const [description, setDescription] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !venue.trim() || !city.trim()) return;
    const startsIso = dateTime
      ? new Date(dateTime).toISOString()
      : new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString();

    createEvent({
      title,
      sport,
      venue,
      city,
      description,
      starts_at: startsIso,
      max_spots: Number(maxSpots) || 25,
    });
    setTitle('');
    setVenue('');
    setCity('');
    setDescription('');
    setDateTime('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-2xl border border-line bg-surface shadow-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-black text-ink flex items-center gap-2">
            <Calendar className="h-4 w-4 text-accent" />
            Host Local Event
          </h3>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-elevated"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            required
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Event title (e.g., Sunday 7AM Group Run)"
            className="w-full h-10 rounded-xl border border-line bg-canvas px-3 text-sm text-ink"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={sport}
              onChange={(e) => setSport(e.target.value as WorkoutType)}
              className="w-full h-10 rounded-xl border border-line bg-canvas px-2.5 text-xs font-semibold text-ink"
            >
              <option value="strength">Strength / Gym</option>
              <option value="run">Run Meetup</option>
              <option value="hybrid">Hybrid / Turf</option>
              <option value="cycle">Group Ride</option>
            </select>
            <input
              type="number"
              min={2}
              max={500}
              value={maxSpots}
              onChange={(e) => setMaxSpots(e.target.value)}
              placeholder="Max spots"
              className="w-full h-10 rounded-xl border border-line bg-canvas px-3 font-mono text-xs text-ink"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <input
              required
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Venue / Gym / Park"
              className="w-full h-10 rounded-xl border border-line bg-canvas px-3 text-xs text-ink"
            />
            <input
              required
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City (e.g., Austin, TX)"
              className="w-full h-10 rounded-xl border border-line bg-canvas px-3 text-xs text-ink"
            />
          </div>

          <input
            type="datetime-local"
            value={dateTime}
            onChange={(e) => setDateTime(e.target.value)}
            className="w-full h-10 rounded-xl border border-line bg-canvas px-3 text-xs text-ink"
          />

          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What to bring, pace/skill level, meetup point..."
            className="w-full rounded-xl border border-line bg-canvas p-3 text-xs text-ink resize-none"
          />

          <div className="flex gap-2 pt-1">
            <Button variant="secondary" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" className="flex-1">
              Publish Event
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
