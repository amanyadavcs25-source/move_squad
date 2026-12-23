'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Play,
  Pause,
  Square,
  Shield,
  Navigation,
  Sparkles,
  Bike,
  Footprints,
  Activity,
  Globe,
  Users,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import type { GpsTrackPoint, WorkoutVisibility } from '@/types/database';
import { useAppStore } from '@/lib/store/useAppStore';
import {
  applyGpsPrivacyMask,
  computeElevationGainMeters,
  computeKmSplits,
  computeTotalDistanceMeters,
  encodePolyline,
  formatDistance,
  formatElevation,
  formatPace,
  generateSimulatedLoopRoute,
  haversineMeters,
} from '@/lib/utils/geo';
import { formatTimer } from '@/lib/utils/format';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { RouteMapCanvas } from './RouteMapCanvas';
import { cn } from '@/lib/utils/cn';

type CardioSport = 'run' | 'cycle' | 'walk';

const SPORT_META: Record<CardioSport, { label: string; defaultTitle: string; icon: React.ElementType }> = {
  run: { label: 'Run', defaultTitle: 'Evening Conditioning Run', icon: Activity },
  cycle: { label: 'Cycle', defaultTitle: 'Zone 2 Road Ride', icon: Bike },
  walk: { label: 'Walk', defaultTitle: 'Recovery Incline Walk', icon: Footprints },
};

export function CardioRecorder() {
  const router = useRouter();
  const profile = useAppStore((s) => s.getCurrentProfile());
  const saveCardioWorkout = useAppStore((s) => s.saveCardioWorkout);

  const [sport, setSport] = useState<CardioSport>('run');
  const [status, setStatus] = useState<'idle' | 'recording' | 'paused' | 'review'>('idle');
  const [points, setPoints] = useState<GpsTrackPoint[]>([]);
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [isSimulated, setIsSimulated] = useState(false);

  const [title, setTitle] = useState(SPORT_META.run.defaultTitle);
  const [caption, setCaption] = useState('');
  const [visibility, setVisibility] = useState<WorkoutVisibility>(profile.default_visibility);
  const [privacyEnabled, setPrivacyEnabled] = useState(profile.gps_privacy_enabled);

  const watchIdRef = useRef<number | null>(null);
  const unit = profile.preferred_unit;

  const stopWatch = () => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopWatch();
  }, []);

  // Elapsed timer when actively recording
  useEffect(() => {
    if (status !== 'recording') return;
    const id = setInterval(() => setElapsedSec((prev) => prev + 1), 1000);
    return () => clearInterval(id);
  }, [status]);

  const maskedPoints = useMemo(
    () => applyGpsPrivacyMask(points, profile.gps_privacy_radius_m, privacyEnabled),
    [points, profile.gps_privacy_radius_m, privacyEnabled]
  );

  const distanceM = useMemo(() => computeTotalDistanceMeters(points), [points]);
  const elevGainM = useMemo(() => computeElevationGainMeters(points), [points]);
  const splits = useMemo(() => computeKmSplits(points), [points]);
  const avgPaceSecPerKm =
    distanceM >= 50 && elapsedSec > 0 ? Math.round((elapsedSec / distanceM) * 1000) : null;

  const currentPaceSecPerKm = useMemo(() => {
    if (points.length < 2) return null;
    const last = points[points.length - 1];
    if (last.speed_mps && last.speed_mps > 0.3) {
      return Math.round(1000 / last.speed_mps);
    }
    const prev = points[points.length - 2];
    const segM = haversineMeters(prev.lat, prev.lng, last.lat, last.lng);
    const dt = (new Date(last.recorded_at).getTime() - new Date(prev.recorded_at).getTime()) / 1000;
    if (segM < 2 || dt <= 0) return avgPaceSecPerKm;
    return Math.round((dt / segM) * 1000);
  }, [points, avgPaceSecPerKm]);

  const startLiveGps = () => {
    setGpsError(null);
    setIsSimulated(false);
    setTitle(SPORT_META[sport].defaultTitle);

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('Geolocation is unavailable in this browser. Try "Simulate Route" to preview GPS tracking.');
      return;
    }

    setPoints([]);
    setElapsedSec(0);
    setStartedAt(new Date().toISOString());
    setStatus('recording');

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const nextPt: GpsTrackPoint = {
          seq: 0,
          recorded_at: new Date(pos.timestamp).toISOString(),
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          altitude_m: pos.coords.altitude,
          speed_mps: pos.coords.speed,
          is_privacy_masked: false,
        };
        setPoints((prev) => {
          const last = prev[prev.length - 1];
          // Ignore GPS drift smaller than 3m
          if (last && haversineMeters(last.lat, last.lng, nextPt.lat, nextPt.lng) < 3) {
            return prev;
          }
          return [...prev, { ...nextPt, seq: prev.length }];
        });
      },
      (err) => {
        setGpsError(`GPS signal issue: ${err.message}. You can switch to "Simulate Route" to test indoors.`);
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
    );
  };

  const handleSimulateRoute = () => {
    stopWatch();
    setGpsError(null);
    setIsSimulated(true);
    const simPoints = generateSimulatedLoopRoute(sport, 30.2616, -97.7431, 48);
    const dur = Math.max(
      60,
      Math.round(
        (new Date(simPoints[simPoints.length - 1].recorded_at).getTime() -
          new Date(simPoints[0].recorded_at).getTime()) /
          1000
      )
    );
    setPoints(simPoints);
    setStartedAt(simPoints[0].recorded_at);
    setElapsedSec(dur);
    setTitle(
      sport === 'run'
        ? 'Simulated Park 5K Loop'
        : sport === 'cycle'
        ? 'Simulated Riverfront Ride'
        : 'Simulated Recovery Walk'
    );
    setStatus('review');
  };

  const handlePauseResume = () => {
    if (status === 'recording') {
      stopWatch();
      setStatus('paused');
    } else if (status === 'paused') {
      setStatus('recording');
    }
  };

  const handleFinishToReview = () => {
    stopWatch();
    setStatus('review');
  };

  const handleSave = () => {
    const publicPts = maskedPoints.filter((p) => !p.is_privacy_masked);
    const polyline = encodePolyline(publicPts.length >= 2 ? publicPts : maskedPoints);

    saveCardioWorkout({
      sport,
      title,
      caption,
      visibility,
      startedAt: startedAt ?? new Date().toISOString(),
      durationSeconds: elapsedSec,
      distanceMeters: distanceM,
      elevationGainM: elevGainM,
      avgPaceSecPerKm,
      trackPoints: maskedPoints,
      splits,
      polylineEncoded: polyline,
      privacyApplied: privacyEnabled,
    });

    router.push('/');
  };

  const handleDiscard = () => {
    stopWatch();
    setPoints([]);
    setElapsedSec(0);
    setStatus('idle');
    setGpsError(null);
    setIsSimulated(false);
  };

  return (
    <div className="space-y-4">
      {/* Sport Selector */}
      {status === 'idle' && (
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(SPORT_META) as CardioSport[]).map((key) => {
            const Icon = SPORT_META[key].icon;
            const active = sport === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setSport(key);
                  setTitle(SPORT_META[key].defaultTitle);
                }}
                className={cn(
                  'rounded-2xl border p-3.5 flex flex-col items-center gap-1.5 transition-all',
                  active
                    ? 'border-accent bg-accent-soft text-accent shadow-sm'
                    : 'border-line bg-surface text-ink-secondary hover:text-ink'
                )}
              >
                <Icon className="h-5 w-5" />
                <span className="text-xs font-extrabold">{SPORT_META[key].label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* GPS Privacy Zone Toggle */}
      <Card className="p-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 border border-sky-500/30">
            <Shield className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-ink">
              GPS Privacy Zone ({profile.gps_privacy_radius_m}m)
            </p>
            <p className="text-[11px] text-ink-muted truncate">
              Masks start & end coordinates from other athletes via RLS
            </p>
          </div>
        </div>
        <input
          type="checkbox"
          checked={privacyEnabled}
          onChange={(e) => setPrivacyEnabled(e.target.checked)}
          className="h-4 w-4 accent-[#B9F36B] shrink-0"
          aria-label="Toggle GPS privacy zone"
        />
      </Card>

      {gpsError && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-400">
          {gpsError}
        </div>
      )}

      {/* Live Metrics Display */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <Badge variant={status === 'recording' ? 'accent' : status === 'review' ? 'pr' : 'muted'}>
            <Navigation className="h-3 w-3" />
            {status === 'idle'
              ? 'GPS Ready'
              : status === 'recording'
              ? 'Recording Live'
              : status === 'paused'
              ? 'Paused'
              : isSimulated
              ? 'Simulated Review'
              : 'Review & Save'}
          </Badge>
          <span className="font-mono text-xs text-ink-muted tabular-nums">
            {points.length} pts
          </span>
        </div>

        <div className="text-center py-1">
          <p className="text-[10px] font-bold uppercase tracking-widest text-ink-muted">
            Elapsed Time
          </p>
          <p className="mt-0.5 text-5xl font-black font-mono tabular-nums tracking-tight text-ink">
            {formatTimer(elapsedSec)}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 border-t border-line pt-4 text-center">
          <div>
            <p className="text-[10px] font-bold uppercase text-ink-muted">Distance</p>
            <p className="mt-0.5 text-base font-black tabular-nums text-ink">
              {formatDistance(distanceM, unit)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-ink-muted">Avg Pace</p>
            <p className="mt-0.5 text-base font-black tabular-nums text-accent">
              {formatPace(avgPaceSecPerKm, unit)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-ink-muted">Current</p>
            <p className="mt-0.5 text-base font-black tabular-nums text-ink">
              {formatPace(currentPaceSecPerKm, unit)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-ink-muted">Elev Gain</p>
            <p className="mt-0.5 text-base font-black tabular-nums text-pr">
              {formatElevation(elevGainM, unit)}
            </p>
          </div>
        </div>
      </Card>

      {/* Live / Review Map Canvas */}
      {points.length >= 2 && (
        <RouteMapCanvas
          title={title}
          points={maskedPoints}
          splits={splits}
          unit={unit}
          isOwner={true}
          privacyApplied={privacyEnabled}
        />
      )}

      {/* Controls by State */}
      {status === 'idle' && (
        <div className="space-y-2.5">
          <Button variant="primary" size="lg" className="w-full" onClick={startLiveGps}>
            <Play className="h-4 w-4 fill-current" />
            Start Live {SPORT_META[sport].label}
          </Button>
          <Button variant="secondary" size="lg" className="w-full" onClick={handleSimulateRoute}>
            <Sparkles className="h-4 w-4 text-pr" />
            Simulate Route (Demo / Indoor Test)
          </Button>
        </div>
      )}

      {(status === 'recording' || status === 'paused') && (
        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="secondary" size="lg" onClick={handlePauseResume}>
            {status === 'recording' ? (
              <>
                <Pause className="h-4 w-4" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                Resume
              </>
            )}
          </Button>
          <Button variant="primary" size="lg" onClick={handleFinishToReview}>
            <Square className="h-4 w-4 fill-current" />
            Finish
          </Button>
        </div>
      )}

      {status === 'review' && (
        <Card className="p-4 space-y-3.5">
          <h3 className="text-sm font-extrabold text-ink">Save Activity</h3>
          <div>
            <label className="block text-[11px] font-bold text-ink-secondary mb-1">
              Activity Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-10 rounded-xl border border-line bg-canvas px-3 text-sm font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-accent/60"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-ink-secondary mb-1">
              Notes
            </label>
            <textarea
              rows={2}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="How did conditioning feel today?"
              className="w-full rounded-xl border border-line bg-canvas p-3 text-sm text-ink resize-none focus:outline-none focus:ring-2 focus:ring-accent/60"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'public', label: 'Public', icon: Globe },
                { id: 'followers', label: 'Followers', icon: Users },
                { id: 'private', label: 'Private', icon: Lock },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setVisibility(opt.id)}
                  className={cn(
                    'rounded-xl border p-2 text-xs font-bold flex items-center justify-center gap-1.5',
                    visibility === opt.id
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-line bg-canvas text-ink-secondary'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {opt.label}
                </button>
              );
            })}
          </div>
          <div className="flex gap-2 pt-1">
            <Button variant="danger" className="flex-1" onClick={handleDiscard}>
              Discard
            </Button>
            <Button variant="primary" className="flex-1" onClick={handleSave}>
              <CheckCircle2 className="h-4 w-4" />
              Publish Route
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
