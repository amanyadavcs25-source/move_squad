'use client';

import { useEffect, useRef, useState } from 'react';
import { X, Download, Share2, Check } from 'lucide-react';
import type { Workout } from '@/types/database';
import { useAppStore } from '@/lib/store/useAppStore';
import { Button } from '@/components/ui/Button';
import { formatDuration, formatVolume, formatWeight, formatDateShort } from '@/lib/utils/format';
import { formatDistance, formatElevation, formatPace } from '@/lib/utils/geo';

export function ShareCardModal({
  workout,
  onClose,
}: {
  workout: Workout | null;
  onClose: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);

  const profiles = useAppStore((s) => s.profiles);
  const exercises = useAppStore((s) => s.exercises);
  const unit = useAppStore((s) => s.getCurrentProfile().preferred_unit);

  const isCardio =
    workout?.workout_type === 'run' ||
    workout?.workout_type === 'cycle' ||
    workout?.workout_type === 'walk';
  const author = workout
    ? profiles.find((p) => p.id === workout.user_id) ?? {
        display_name: 'VYRO Athlete',
        username: 'athlete',
      }
    : null;

  useEffect(() => {
    if (!workout || !author || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 720;
    const H = 900;
    canvas.width = W;
    canvas.height = H;

    // Background — Obsidian gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#101114');
    bg.addColorStop(0.55, '#15181E');
    bg.addColorStop(1, '#0C0D10');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle electric lime ambient glow
    const glow = ctx.createRadialGradient(W * 0.82, H * 0.14, 10, W * 0.82, H * 0.14, 340);
    glow.addColorStop(0, 'rgba(185, 243, 107, 0.22)');
    glow.addColorStop(1, 'rgba(185, 243, 107, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Card frame border
    ctx.strokeStyle = '#282C35';
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, W - 64, H - 64);

    // Brand Mark top-left
    ctx.fillStyle = '#F5F5F2';
    ctx.font = '900 32px system-ui, -apple-system, sans-serif';
    ctx.fillText('VY', 64, 96);
    ctx.fillStyle = '#B9F36B';
    ctx.fillText('RO', 110, 96);

    ctx.fillStyle = '#777C86';
    ctx.font = '600 14px system-ui, -apple-system, sans-serif';
    ctx.fillText('MOVE WITH PURPOSE.', 64, 122);

    // Date top-right
    ctx.textAlign = 'right';
    ctx.fillStyle = '#777C86';
    ctx.font = '600 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(formatDateShort(workout.started_at), W - 64, 96);
    ctx.textAlign = 'left';

    // Workout badge
    ctx.fillStyle = 'rgba(185, 243, 107, 0.14)';
    ctx.fillRect(64, 178, isCardio ? 156 : 168, 34);
    ctx.fillStyle = '#B9F36B';
    ctx.font = '800 14px system-ui, -apple-system, sans-serif';
    ctx.fillText(isCardio ? 'CARDIO · GPS' : 'STRENGTH LOG', 80, 200);

    // Title
    ctx.fillStyle = '#F5F5F2';
    ctx.font = '900 44px system-ui, -apple-system, sans-serif';
    const titleLines = workout.title.length > 26 ? [workout.title.slice(0, 26), workout.title.slice(26, 52)] : [workout.title];
    titleLines.forEach((line, idx) => {
      ctx.fillText(line.trim(), 64, 274 + idx * 54);
    });

    const statsY = titleLines.length > 1 ? 410 : 366;

    // 3 Hero Stats
    const statItems = isCardio
      ? [
          { label: 'DISTANCE', value: formatDistance(workout.distance_meters, unit) },
          { label: 'AVG PACE', value: formatPace(workout.avg_pace_sec_per_km, unit) },
          { label: 'ELEVATION', value: formatElevation(workout.elevation_gain_m, unit) },
        ]
      : [
          { label: 'VOLUME', value: formatVolume(workout.total_volume_kg, unit) },
          { label: 'SETS', value: `${workout.total_sets}` },
          { label: 'TIME', value: formatDuration(workout.duration_seconds) },
        ];

    // Divider line
    ctx.strokeStyle = '#282C35';
    ctx.beginPath();
    ctx.moveTo(64, statsY - 26);
    ctx.lineTo(W - 64, statsY - 26);
    ctx.stroke();

    statItems.forEach((st, idx) => {
      const x = 64 + idx * 204;
      ctx.fillStyle = '#777C86';
      ctx.font = '700 14px system-ui, -apple-system, sans-serif';
      ctx.fillText(st.label, x, statsY + 8);
      ctx.fillStyle = idx === 0 ? '#B9F36B' : '#F5F5F2';
      ctx.font = '900 34px system-ui, -apple-system, sans-serif';
      ctx.fillText(st.value, x, statsY + 54);
    });

    ctx.beginPath();
    ctx.moveTo(64, statsY + 88);
    ctx.lineTo(W - 64, statsY + 88);
    ctx.stroke();

    // Top Highlights or Route Hint
    const bodyY = statsY + 132;
    if (!isCardio && workout.exercises.length > 0) {
      ctx.fillStyle = '#777C86';
      ctx.font = '700 14px system-ui, -apple-system, sans-serif';
      ctx.fillText('TOP LIFTS', 64, bodyY);

      workout.exercises.slice(0, 4).forEach((we, idx) => {
        const ex = exercises.find((e) => e.id === we.exercise_id);
        const topSet = we.sets.reduce(
          (best, s) => (s.estimated_1rm_kg > (best?.estimated_1rm_kg ?? -1) ? s : best),
          we.sets[0]
        );
        const rowY = bodyY + 46 + idx * 46;
        ctx.fillStyle = '#F5F5F2';
        ctx.font = '700 22px system-ui, -apple-system, sans-serif';
        ctx.fillText((ex?.name ?? 'Exercise').slice(0, 26), 64, rowY);

        if (topSet) {
          ctx.textAlign = 'right';
          ctx.fillStyle = '#B9F36B';
          ctx.font = '800 22px ui-monospace, monospace';
          ctx.fillText(`${formatWeight(topSet.weight_kg, unit)} × ${topSet.reps}`, W - 64, rowY);
          ctx.textAlign = 'left';
        }
      });
    } else if (isCardio && workout.gps_track_points && workout.gps_track_points.length >= 2) {
      const pts = workout.gps_track_points.filter((p) => !p.is_privacy_masked);
      const drawPts = pts.length >= 2 ? pts : workout.gps_track_points;
      const lats = drawPts.map((p) => p.lat);
      const lngs = drawPts.map((p) => p.lng);
      const minLat = Math.min(...lats);
      const maxLat = Math.max(...lats);
      const minLng = Math.min(...lngs);
      const maxLng = Math.max(...lngs);
      const scale = Math.min(540 / Math.max(0.0005, maxLng - minLng), 185 / Math.max(0.0005, maxLat - minLat));
      const ox = (W - (maxLng - minLng) * scale) / 2;
      const oy = bodyY + 185;

      ctx.strokeStyle = '#B9F36B';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      drawPts.forEach((p, idx) => {
        const x = ox + (p.lng - minLng) * scale;
        const y = oy - (p.lat - minLat) * scale;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }

    // PR Pill
    if (workout.pr_count > 0) {
      ctx.fillStyle = '#B9F36B';
      ctx.fillRect(64, H - 180, 180, 42);
      ctx.fillStyle = '#101114';
      ctx.font = '900 18px system-ui, -apple-system, sans-serif';
      ctx.fillText(`★ ${workout.pr_count} NEW PR${workout.pr_count > 1 ? 'S' : ''}`, 86, H - 153);
    }

    // Footer Athlete line
    ctx.fillStyle = '#F5F5F2';
    ctx.font = '800 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(author.display_name, 64, H - 86);
    ctx.fillStyle = '#777C86';
    ctx.font = '600 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(`@${author.username}`, 64, H - 60);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#777C86';
    ctx.font = '700 16px system-ui, -apple-system, sans-serif';
    ctx.fillText('TRAIN · TRACK · CONNECT · EVOLVE', W - 64, H - 64);
    ctx.textAlign = 'left';
  }, [workout, author, exercises, unit, isCardio]);

  if (!workout) return null;

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `vyro-${workout.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'session'}.png`;
    a.click();
  };

  const handleShareText = async () => {
    const text = isCardio
      ? `${workout.title} — ${formatDistance(workout.distance_meters, unit)} @ ${formatPace(workout.avg_pace_sec_per_km, unit)} on VYRO`
      : `${workout.title} — ${formatVolume(workout.total_volume_kg, unit)} across ${workout.total_sets} sets on VYRO`;
    try {
      if (navigator.share) {
        await navigator.share({ title: workout.title, text });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Canceled
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-2xl border border-line bg-surface shadow-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-black text-ink">Share Activity Card</h3>
            <p className="text-[11px] text-ink-muted">Sized for Instagram Stories & WhatsApp</p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-elevated"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-xl overflow-hidden border border-line bg-[#101114]">
          <canvas ref={canvasRef} className="w-full h-auto block" />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button variant="primary" size="md" onClick={handleDownload}>
            <Download className="h-4 w-4" />
            Save PNG
          </Button>
          <Button variant="secondary" size="md" onClick={() => void handleShareText()}>
            {copied ? (
              <>
                <Check className="h-4 w-4 text-accent" />
                Copied!
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4" />
                Share Link
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
