import type { CardioSplit, GpsTrackPoint, UnitSystem } from '@/types/database';

const EARTH_RADIUS_M = 6371000;
const M_TO_MI = 0.000621371192;
const M_TO_FT = 3.28084;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Great-circle distance in meters using the Haversine formula */
export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Total distance in meters across ordered GPS track points */
export function computeTotalDistanceMeters(points: GpsTrackPoint[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += haversineMeters(
      points[i - 1].lat,
      points[i - 1].lng,
      points[i].lat,
      points[i].lng
    );
  }
  return Math.round(total * 10) / 10;
}

/** Total positive elevation gain with 1.5m jitter threshold */
export function computeElevationGainMeters(points: GpsTrackPoint[]): number {
  let gain = 0;
  let lastValidAlt: number | null = null;

  for (const pt of points) {
    if (pt.altitude_m === null || !Number.isFinite(pt.altitude_m)) continue;
    if (lastValidAlt === null) {
      lastValidAlt = pt.altitude_m;
      continue;
    }
    const delta = pt.altitude_m - lastValidAlt;
    if (delta >= 1.5) {
      gain += delta;
      lastValidAlt = pt.altitude_m;
    } else if (delta <= -1.5) {
      lastValidAlt = pt.altitude_m;
    }
  }
  return Math.round(gain * 10) / 10;
}

/**
 * Flags start and end coordinates inside the athlete's privacy zone radius.
 * Matches Supabase RLS policy: non-owners can only read is_privacy_masked = FALSE points.
 */
export function applyGpsPrivacyMask(
  points: GpsTrackPoint[],
  radiusMeters: number,
  enabled: boolean
): GpsTrackPoint[] {
  if (!enabled || radiusMeters <= 0 || points.length < 4) {
    return points.map((pt) => ({ ...pt, is_privacy_masked: false }));
  }

  const startPt = points[0];
  const endPt = points[points.length - 1];

  return points.map((pt) => {
    const distFromStart = haversineMeters(pt.lat, pt.lng, startPt.lat, startPt.lng);
    const distFromEnd = haversineMeters(pt.lat, pt.lng, endPt.lat, endPt.lng);
    return {
      ...pt,
      is_privacy_masked: distFromStart <= radiusMeters || distFromEnd <= radiusMeters,
    };
  });
}

/** Computes 1 km splits from raw GPS points */
export function computeKmSplits(points: GpsTrackPoint[]): CardioSplit[] {
  if (points.length < 2) return [];

  const splits: CardioSplit[] = [];
  let accumDist = 0;
  let splitStartIdx = 0;
  let splitNum = 1;

  for (let i = 1; i < points.length; i++) {
    const seg = haversineMeters(
      points[i - 1].lat,
      points[i - 1].lng,
      points[i].lat,
      points[i].lng
    );
    accumDist += seg;

    if (accumDist >= 1000) {
      const t0 = new Date(points[splitStartIdx].recorded_at).getTime();
      const t1 = new Date(points[i].recorded_at).getTime();
      const durSec = Math.max(1, Math.round((t1 - t0) / 1000));
      const alt0 = points[splitStartIdx].altitude_m ?? 0;
      const alt1 = points[i].altitude_m ?? 0;
      splits.push({
        split_number: splitNum,
        distance_m: Math.round(accumDist),
        duration_seconds: durSec,
        pace_sec_per_km: Math.round((durSec / accumDist) * 1000),
        elevation_delta_m: Math.round(alt1 - alt0),
      });
      splitNum += 1;
      accumDist = 0;
      splitStartIdx = i;
    }
  }

  // Trailing partial split (>= 150m)
  if (accumDist >= 150 && splitStartIdx < points.length - 1) {
    const last = points[points.length - 1];
    const t0 = new Date(points[splitStartIdx].recorded_at).getTime();
    const t1 = new Date(last.recorded_at).getTime();
    const durSec = Math.max(1, Math.round((t1 - t0) / 1000));
    const alt0 = points[splitStartIdx].altitude_m ?? 0;
    const alt1 = last.altitude_m ?? 0;
    splits.push({
      split_number: splitNum,
      distance_m: Math.round(accumDist),
      duration_seconds: durSec,
      pace_sec_per_km: Math.round((durSec / accumDist) * 1000),
      elevation_delta_m: Math.round(alt1 - alt0),
    });
  }

  return splits;
}

/** Standard Google/Mapbox Polyline Algorithm Encoder (precision 1e5) */
export function encodePolyline(points: Pick<GpsTrackPoint, 'lat' | 'lng'>[]): string {
  let result = '';
  let lastLat = 0;
  let lastLng = 0;

  const encodeValue = (val: number) => {
    let v = val < 0 ? ~(val << 1) : val << 1;
    let chunk = '';
    while (v >= 0x20) {
      chunk += String.fromCharCode((0x20 | (v & 0x1f)) + 63);
      v >>= 5;
    }
    chunk += String.fromCharCode(v + 63);
    return chunk;
  };

  for (const pt of points) {
    const lat = Math.round(pt.lat * 1e5);
    const lng = Math.round(pt.lng * 1e5);
    result += encodeValue(lat - lastLat);
    result += encodeValue(lng - lastLng);
    lastLat = lat;
    lastLng = lng;
  }
  return result;
}

export function formatDistance(meters: number, unit: UnitSystem): string {
  if (unit === 'imperial') {
    return `${(meters * M_TO_MI).toFixed(2)} mi`;
  }
  return `${(meters / 1000).toFixed(2)} km`;
}

export function formatPace(secPerKm: number | null | undefined, unit: UnitSystem): string {
  if (!secPerKm || !Number.isFinite(secPerKm) || secPerKm <= 0 || secPerKm > 3600) {
    return '--:--';
  }
  const paceSec = unit === 'imperial' ? secPerKm * 1.609344 : secPerKm;
  const mins = Math.floor(paceSec / 60);
  const secs = Math.floor(paceSec % 60);
  return `${mins}:${secs.toString().padStart(2, '0')} /${unit === 'imperial' ? 'mi' : 'km'}`;
}

export function formatElevation(meters: number, unit: UnitSystem): string {
  if (unit === 'imperial') {
    return `${Math.round(meters * M_TO_FT)} ft`;
  }
  return `${Math.round(meters)} m`;
}

/** Generates a realistic park loop route for indoor/desktop Demo Mode simulation */
export function generateSimulatedLoopRoute(
  sport: 'run' | 'cycle' | 'walk',
  startLat = 30.2616,
  startLng = -97.7431,
  pointCount = 48
): GpsTrackPoint[] {
  const radiusLat = sport === 'cycle' ? 0.022 : sport === 'run' ? 0.0085 : 0.0042;
  const radiusLng = sport === 'cycle' ? 0.028 : sport === 'run' ? 0.0125 : 0.0055;
  const stepSeconds = sport === 'cycle' ? 14 : sport === 'run' ? 22 : 34;
  const baseSpeed = sport === 'cycle' ? 7.8 : sport === 'run' ? 3.45 : 1.45;
  const startTimeMs = Date.now() - pointCount * stepSeconds * 1000;

  const pts: GpsTrackPoint[] = [];
  for (let i = 0; i < pointCount; i++) {
    const theta = (i / (pointCount - 1)) * Math.PI * 2;
    // Slight organic wobble so route looks like real trails/paths rather than a perfect circle
    const wobble = Math.sin(theta * 3) * 0.14 + Math.cos(theta * 5) * 0.06;
    const lat = startLat + Math.sin(theta) * radiusLat * (1 + wobble);
    const lng = startLng + (1 - Math.cos(theta)) * radiusLng * (1 - wobble * 0.5);
    const alt = 148 + Math.sin(theta * 2) * 14 + Math.cos(theta * 4) * 5;
    pts.push({
      seq: i,
      recorded_at: new Date(startTimeMs + i * stepSeconds * 1000).toISOString(),
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      altitude_m: Number(alt.toFixed(1)),
      speed_mps: Number((baseSpeed + Math.sin(i * 0.5) * 0.35).toFixed(2)),
      heart_rate_bpm: Math.round(138 + Math.sin(theta * 2) * 16),
      is_privacy_masked: false,
    });
  }
  return pts;
}

/** Exports a workout route as GPX 1.1 XML */
export function exportWorkoutToGpx(title: string, points: GpsTrackPoint[]): string {
  const safeTitle = title.replace(/[<>&'"]/g, '');
  const trkpts = points
    .map(
      (pt) =>
        `      <trkpt lat="${pt.lat}" lon="${pt.lng}">${
          pt.altitude_m !== null ? `<ele>${pt.altitude_m}</ele>` : ''
        }<time>${pt.recorded_at}</time></trkpt>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Move Squad" xmlns="http://www.topografix.com/GPX/1/1">
  <trk>
    <name>${safeTitle}</name>
    <trkseg>
${trkpts}
    </trkseg>
  </trk>
</gpx>`;
}
