'use client';

import { useState } from 'react';
import { VyroMark } from '@/components/ui/VyroLogo';
import { Button } from '@/components/ui/Button';
import { useAppStore } from '@/lib/store/useAppStore';
import type { UnitSystem } from '@/types/database';
import { cn } from '@/lib/utils/cn';

const FOCUSES = ['Strength', 'Powerbuilding', 'Hypertrophy', 'Hybrid Athlete', 'Running & Endurance'];

export function OnboardingModal() {
  const authUser = useAppStore((s) => s.authUser);
  const profile = useAppStore((s) => s.getCurrentProfile());
  const hasCompletedOnboarding = useAppStore((s) => s.hasCompletedOnboarding);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const setWeeklyGoal = useAppStore((s) => s.setWeeklyGoal);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);

  const [focus, setFocus] = useState(profile.primary_focus || 'Strength');
  const [unit, setUnit] = useState<UnitSystem>(profile.preferred_unit);
  const [city, setCity] = useState(profile.location ?? '');
  const [goal, setGoal] = useState(4);

  // Only prompt newly signed-in live users once
  if (!authUser || hasCompletedOnboarding) return null;

  const handleFinish = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      primary_focus: focus,
      preferred_unit: unit,
      location: city.trim() || null,
    });
    setWeeklyGoal(goal);
    completeOnboarding();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-md p-0 sm:p-4">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-2xl border border-line bg-surface shadow-2xl p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-canvas border border-line">
            <VyroMark className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-black text-ink">
              Welcome, {authUser.display_name.split(' ')[0]}!
            </h2>
            <p className="text-xs text-ink-muted">
              Set up your VYRO profile in 10 seconds.
            </p>
          </div>
        </div>

        <form onSubmit={handleFinish} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-ink-secondary mb-2">
              Primary Training Focus
            </label>
            <div className="flex flex-wrap gap-1.5">
              {FOCUSES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFocus(item)}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-xs font-bold transition-colors',
                    focus === item
                      ? 'border-accent bg-accent text-accent-foreground'
                      : 'border-line bg-canvas text-ink-secondary hover:text-ink'
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-ink-secondary mb-1.5">
                Units
              </label>
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-canvas p-1">
                {(['metric', 'imperial'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnit(u)}
                    className={cn(
                      'rounded-lg py-1.5 text-xs font-bold',
                      unit === u
                        ? 'bg-accent text-accent-foreground'
                        : 'text-ink-muted hover:text-ink'
                    )}
                  >
                    {u === 'metric' ? 'KG' : 'LBS'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-ink-secondary mb-1.5">
                Weekly Goal
              </label>
              <select
                value={goal}
                onChange={(e) => setGoal(Number(e.target.value))}
                className="w-full h-10 rounded-xl border border-line bg-canvas px-3 text-xs font-bold text-ink"
              >
                {[3, 4, 5, 6, 7].map((n) => (
                  <option key={n} value={n}>
                    {n} workouts / week
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-ink-secondary mb-1.5">
              City (for nearby events)
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g., Austin, TX or Mumbai, IN"
              className="w-full h-10 rounded-xl border border-line bg-canvas px-3 text-sm text-ink"
            />
          </div>

          <Button type="submit" variant="primary" size="lg" className="w-full">
            Start Training →
          </Button>
        </form>
      </div>
    </div>
  );
}
