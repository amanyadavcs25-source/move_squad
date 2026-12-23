'use client';

import { useMemo, useState } from 'react';
import {
  MapPin,
  Calendar,
  Users,
  Navigation,
  Search,
  Check,
  Plus,
} from 'lucide-react';
import type { WorkoutType } from '@/types/database';
import { useAppStore } from '@/lib/store/useAppStore';
import { haversineMeters, formatDistance } from '@/lib/utils/geo';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CreateEventModal } from './CreateEventModal';
import { cn } from '@/lib/utils/cn';

const SPORTS: (WorkoutType | 'all')[] = ['all', 'strength', 'run', 'hybrid', 'cycle'];

export function EventsSection({ showHeader = false }: { showHeader?: boolean }) {
  const [query, setQuery] = useState('');
  const [sport, setSport] = useState<WorkoutType | 'all'>('all');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locStatus, setLocStatus] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const events = useAppStore((s) => s.events);
  const toggleRsvpEvent = useAppStore((s) => s.toggleRsvpEvent);
  const unit = useAppStore((s) => s.getCurrentProfile().preferred_unit);

  const handleUseLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocStatus('Location unavailable in this browser.');
      return;
    }
    setLocStatus('Locating...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocStatus('Sorted by distance from you');
      },
      () => {
        setLocStatus('Location permission denied — filter by city instead.');
      },
      { timeout: 8000 }
    );
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events
      .filter((ev) => {
        if (sport !== 'all' && ev.sport !== sport) return false;
        if (
          q &&
          !ev.title.toLowerCase().includes(q) &&
          !ev.city.toLowerCase().includes(q) &&
          !ev.venue.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .map((ev) => ({
        ...ev,
        distanceM: userCoords
          ? haversineMeters(userCoords.lat, userCoords.lng, ev.lat, ev.lng)
          : null,
      }))
      .sort((a, b) => {
        if (a.distanceM !== null && b.distanceM !== null) return a.distanceM - b.distanceM;
        return new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime();
      });
  }, [events, query, sport, userCoords]);

  const formatEventDate = (iso: string) =>
    new Date(iso).toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });

  return (
    <div className="space-y-3.5">
      {showHeader && (
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-ink">
              Nearby Events
            </h1>
            <p className="mt-0.5 text-sm text-ink-muted">
              Physical gym socials, group runs, and local meets happening near you.
            </p>
          </div>
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Host
          </Button>
        </div>
      )}

      {/* Search & Location Filter */}
      <Card className="p-3 space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search city, venue, or event..."
              className="w-full h-9 rounded-xl border border-line bg-canvas pl-9 pr-3 text-xs text-ink"
            />
          </div>
          <Button variant="secondary" size="sm" onClick={handleUseLocation}>
            <Navigation className="h-3.5 w-3.5 text-accent" />
            Near Me
          </Button>
          {!showHeader && (
            <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Host
            </Button>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {SPORTS.map((s) => (
              <button
                key={s}
                onClick={() => setSport(s)}
                className={cn(
                  'shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase transition-colors',
                  sport === s
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-line bg-canvas text-ink-muted hover:text-ink'
                )}
              >
                {s}
              </button>
            ))}
          </div>
          {locStatus && <span className="text-[10px] text-ink-muted">{locStatus}</span>}
        </div>
      </Card>

      {/* Events List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <Card className="p-8 text-center">
            <Calendar className="mx-auto h-7 w-7 text-ink-muted" />
            <p className="mt-2 text-sm font-bold text-ink">No events match your filter</p>
            <p className="mt-1 text-xs text-ink-muted">
              Try another city or host the first local meetup in your area!
            </p>
          </Card>
        ) : (
          filtered.map((ev) => (
            <Card key={ev.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge variant="accent" className="uppercase text-[10px]">
                      {ev.sport}
                    </Badge>
                    {ev.distanceM !== null && (
                      <Badge variant="muted">
                        {formatDistance(ev.distanceM, unit)} away
                      </Badge>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-sm font-extrabold text-ink">
                    {ev.title}
                  </h3>
                  <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
                    {ev.description}
                  </p>
                </div>

                <Button
                  variant={ev.is_rsvped ? 'secondary' : 'primary'}
                  size="sm"
                  className="shrink-0"
                  onClick={() => toggleRsvpEvent(ev.id)}
                >
                  {ev.is_rsvped ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-accent" />
                      Going
                    </>
                  ) : (
                    'RSVP'
                  )}
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-muted border-t border-line pt-2.5">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3 text-accent" />
                  {formatEventDate(ev.starts_at)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-accent" />
                  {ev.venue} · {ev.city}
                </span>
                <span className="inline-flex items-center gap-1 ml-auto font-mono tabular-nums">
                  <Users className="h-3 w-3" />
                  {ev.attendee_ids.length}/{ev.max_spots}
                </span>
              </div>
            </Card>
          ))
        )}
      </div>

      <CreateEventModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
