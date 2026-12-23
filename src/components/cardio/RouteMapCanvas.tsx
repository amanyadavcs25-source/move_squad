'use client';

import { useMemo, useState } from 'react';
import { Shield, Mountain, Download, ChevronDown, ChevronUp } from 'lucide-react';
import type { CardioSplit, GpsTrackPoint, UnitSystem } from '@/types/database';
import { exportWorkoutToGpx, formatElevation, formatPace } from '@/lib/utils/geo';
import { cn } from '@/lib/utils/cn';

export function RouteMapCanvas({
  title,
  points,
  splits = [],
  unit,
  isOwner,
  privacyApplied,
  compact = false,
}: {
  title: string;
  points: GpsTrackPoint[];
  splits?: CardioSplit[];
  unit: UnitSystem;
  isOwner: boolean;
  privacyApplied?: boolean;
  compact?: boolean;
}) {
  const [showSplits, setShowSplits] = useState(false);

  // Enforce privacy visibility identically to Supabase RLS:
  // non-owners only ever plot non-masked track coordinates.
  const visiblePoints = useMemo(() => {
    if (isOwner) return points;
    const unmasked = points.filter((p) => !p.is_privacy_masked);
    return unmasked.length >= 2 ? unmasked : points;
  }, [points, isOwner]);

  const geometry = useMemo(() => {
    if (visiblePoints.length < 2) return null;

    const lats = visiblePoints.map((p) => p.lat);
    const lngs = visiblePoints.map((p) => p.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    const w = 420;
    const h = compact ? 185 : 220;
    const pad = 24;
    const latSpan = Math.max(0.0005, maxLat - minLat);
    const lngSpan = Math.max(0.0005, maxLng - minLng);
    const scale = Math.min((w - pad * 2) / lngSpan, (h - pad * 2) / latSpan);

    const offsetX = (w - lngSpan * scale) / 2;
    const offsetY = (h - latSpan * scale) / 2;

    const project = (pt: GpsTrackPoint) => ({
      x: offsetX + (pt.lng - minLng) * scale,
      y: h - (offsetY + (pt.lat - minLat) * scale),
    });

    const projected = visiblePoints.map((pt) => ({
      ...project(pt),
      masked: pt.is_privacy_masked,
    }));

    // Split into public polyline path vs masked dashed path (owner view)
    const publicPoints = projected
      .filter((p) => !p.masked)
      .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(' ');

    const fullPath = projected
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');

    const firstPublic = projected.find((p) => !p.masked) ?? projected[0];
    const lastPublic =
      [...projected].reverse().find((p) => !p.masked) ?? projected[projected.length - 1];

    // Elevation profile path
    const alts = visiblePoints.map((p) => p.altitude_m ?? 0);
    const minAlt = Math.min(...alts);
    const maxAlt = Math.max(...alts);
    const altSpan = Math.max(1, maxAlt - minAlt);
    const elevPath = alts
      .map((a, i) => {
        const x = (i / Math.max(1, alts.length - 1)) * 420;
        const y = 34 - ((a - minAlt) / altSpan) * 28;
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');

    return {
      w,
      h,
      publicPoints,
      fullPath,
      firstPt: projected[0],
      lastPt: projected[projected.length - 1],
      firstPublic,
      lastPublic,
      elevPath,
      hasMasked: projected.some((p) => p.masked),
      minAlt,
      maxAlt,
    };
  }, [visiblePoints, compact]);

  if (!geometry) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-canvas/70 px-4 py-8 text-center text-xs text-ink-muted">
        Waiting for GPS track points...
      </div>
    );
  }

  const handleDownloadGpx = () => {
    const xml = exportWorkoutToGpx(title, isOwner ? points : points.filter((p) => !p.is_privacy_masked));
    const blob = new Blob([xml], { type: 'application/gpx+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'move-squad-route'}.gpx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const fastestPace =
    splits.length > 0 ? Math.min(...splits.map((s) => s.pace_sec_per_km)) : 1;

  return (
    <div className="space-y-2">
      {/* Athletic Dark Map Frame */}
      <div className="relative overflow-hidden rounded-xl border border-line bg-[#0b0e14]">
        <svg
          viewBox={`0 0 ${geometry.w} ${geometry.h}`}
          className="w-full h-auto block"
          role="img"
          aria-label={`Route map for ${title}`}
        >
          {/* Subtle topographic grid */}
          <defs>
            <pattern
              id="move-squad-grid"
              width="28"
              height="28"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 28 0 L 0 0 0 28"
                fill="none"
                stroke="rgba(148,163,184,0.08)"
                strokeWidth="1"
              />
            </pattern>
            <filter id="route-glow">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect width={geometry.w} height={geometry.h} fill="url(#move-squad-grid)" />

          {/* Owner sees dimmed dashed privacy-masked segments */}
          {isOwner && geometry.hasMasked && (
            <>
              <circle
                cx={geometry.firstPt.x}
                cy={geometry.firstPt.y}
                r="22"
                fill="rgba(56,189,248,0.12)"
                stroke="rgba(56,189,248,0.45)"
                strokeWidth="1.2"
                strokeDasharray="3 3"
              />
              <path
                d={geometry.fullPath}
                fill="none"
                stroke="rgba(148,163,184,0.45)"
                strokeWidth="2.5"
                strokeDasharray="5 5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {/* Primary Public Route Polyline */}
          {geometry.publicPoints && (
            <polyline
              points={geometry.publicPoints}
              fill="none"
              stroke="#FF5C1A"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter="url(#route-glow)"
            />
          )}

          {/* Start / Finish markers */}
          <circle
            cx={geometry.firstPublic.x}
            cy={geometry.firstPublic.y}
            r="5.5"
            fill="#22C55E"
            stroke="#0b0e14"
            strokeWidth="2"
          />
          <circle
            cx={geometry.lastPublic.x}
            cy={geometry.lastPublic.y}
            r="5.5"
            fill="#F5B942"
            stroke="#0b0e14"
            strokeWidth="2"
          />
        </svg>

        {/* Overlay Badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
          {privacyApplied ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/35 bg-[#0b0e14]/85 px-2 py-0.5 text-[10px] font-bold text-sky-400 backdrop-blur-sm">
              <Shield className="h-3 w-3" />
              Privacy Zone Active
            </span>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={handleDownloadGpx}
            className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#0b0e14]/85 px-2 py-0.5 text-[10px] font-bold text-slate-200 hover:text-white hover:border-white/35 backdrop-blur-sm transition-colors"
            title="Export route as GPX"
          >
            <Download className="h-3 w-3" />
            GPX
          </button>
        </div>

        {/* Elevation Sparkline Footer */}
        <div className="border-t border-white/10 bg-[#0d1118]/90 px-3 py-1.5">
          <div className="flex items-center justify-between text-[10px] text-slate-400 mb-0.5">
            <span className="inline-flex items-center gap-1 font-semibold">
              <Mountain className="h-3 w-3 text-amber-400" />
              Elevation Profile
            </span>
            <span className="font-mono tabular-nums">
              {formatElevation(geometry.minAlt, unit)} – {formatElevation(geometry.maxAlt, unit)}
            </span>
          </div>
          <svg viewBox="0 0 420 38" className="w-full h-7 block">
            <path
              d={`${geometry.elevPath} L 420 38 L 0 38 Z`}
              fill="rgba(245, 185, 66, 0.14)"
            />
            <path
              d={geometry.elevPath}
              fill="none"
              stroke="#F5B942"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>

      {/* Expandable KM Splits */}
      {splits.length > 0 && (
        <div className="rounded-xl border border-line bg-canvas/55 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowSplits(!showSplits)}
            className="w-full flex items-center justify-between px-3 py-2 text-[11px] font-bold text-ink-secondary hover:text-ink"
          >
            <span>Splits ({splits.length} km)</span>
            {showSplits ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
          {showSplits && (
            <div className="border-t border-line px-3 py-2 space-y-1.5">
              {splits.map((sp) => {
                const ratio = Math.min(100, Math.max(30, (fastestPace / sp.pace_sec_per_km) * 100));
                return (
                  <div
                    key={sp.split_number}
                    className="grid grid-cols-[36px_74px_1fr_44px] items-center gap-2 text-[11px] font-mono tabular-nums"
                  >
                    <span className="font-bold text-ink-muted">K{sp.split_number}</span>
                    <span className="font-bold text-ink">
                      {formatPace(sp.pace_sec_per_km, unit)}
                    </span>
                    <div className="h-2 rounded-full bg-surface-elevated overflow-hidden">
                      <div
                        className={cn(
                          'h-full rounded-full',
                          sp.pace_sec_per_km === fastestPace ? 'bg-pr' : 'bg-accent'
                        )}
                        style={{ width: `${ratio}%` }}
                      />
                    </div>
                    <span
                      className={cn(
                        'text-right text-[10px]',
                        sp.elevation_delta_m >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      )}
                    >
                      {sp.elevation_delta_m >= 0 ? '+' : ''}
                      {sp.elevation_delta_m}m
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
