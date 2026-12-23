'use client';

import { useMemo, useRef, useState } from 'react';
import { Lock, Plus, Scale, Camera, Eye, EyeOff, Trash2 } from 'lucide-react';
import { useAppStore } from '@/lib/store/useAppStore';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { displayToKg, kgToDisplay, unitLabel } from '@/lib/utils/fitness';
import { formatDateShort } from '@/lib/utils/format';

export function PrivateBodyMetricsCard() {
  const [bwInput, setBwInput] = useState('');
  const [bfInput, setBfInput] = useState('');
  const [blurPhotos, setBlurPhotos] = useState(true);
  const [poseLabel, setPoseLabel] = useState('Front');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const bodyMetrics = useAppStore((s) => s.bodyMetrics);
  const progressPhotos = useAppStore((s) => s.progressPhotos);
  const addBodyMetric = useAppStore((s) => s.addBodyMetric);
  const addProgressPhoto = useAppStore((s) => s.addProgressPhoto);
  const deleteProgressPhoto = useAppStore((s) => s.deleteProgressPhoto);
  const unit = useAppStore((s) => s.getCurrentProfile().preferred_unit);

  const sparkPath = useMemo(() => {
    if (bodyMetrics.length < 2) return null;
    const weights = bodyMetrics.map((m) => kgToDisplay(m.body_weight_kg, unit));
    const minW = Math.min(...weights);
    const maxW = Math.max(...weights);
    const span = Math.max(0.5, maxW - minW);
    return weights
      .map((w, i) => {
        const x = (i / Math.max(1, weights.length - 1)) * 320;
        const y = 38 - ((w - minW) / span) * 30;
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [bodyMetrics, unit]);

  const handleLogMetric = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = parseFloat(bwInput);
    if (!Number.isFinite(raw) || raw <= 0) return;
    const bf = parseFloat(bfInput);
    addBodyMetric(
      displayToKg(raw, unit),
      Number.isFinite(bf) && bf > 0 ? bf : null
    );
    setBwInput('');
    setBfInput('');
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const latestBw = bodyMetrics[bodyMetrics.length - 1]?.body_weight_kg ?? null;
        addProgressPhoto({
          pose_label: poseLabel,
          preview_url: reader.result,
          body_weight_kg: latestBw,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <Card className="p-4 space-y-4 border-emerald-500/25">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-extrabold text-ink flex items-center gap-2">
          <Scale className="h-4 w-4 text-emerald-400" />
          Body Metrics & Progress Vault
        </h2>
        <Badge variant="success">
          <Lock className="h-3 w-3" />
          Only You
        </Badge>
      </div>

      {/* Body Weight Mini Sparkline */}
      {sparkPath && (
        <div className="rounded-xl border border-line bg-[#0b0e14] px-3 py-2">
          <svg viewBox="0 0 320 44" className="w-full h-10 block">
            <path
              d={`${sparkPath} L 320 44 L 0 44 Z`}
              fill="rgba(34, 197, 94, 0.14)"
            />
            <path
              d={sparkPath}
              fill="none"
              stroke="#22C55E"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </div>
      )}

      {/* Weight / BF Form */}
      <form onSubmit={handleLogMetric} className="flex items-center gap-2">
        <input
          type="number"
          step="0.1"
          value={bwInput}
          onChange={(e) => setBwInput(e.target.value)}
          placeholder={`Weight (${unitLabel(unit)})`}
          className="flex-1 h-9 rounded-xl border border-line bg-canvas px-3 text-xs font-mono text-ink"
        />
        <input
          type="number"
          step="0.1"
          value={bfInput}
          onChange={(e) => setBfInput(e.target.value)}
          placeholder="BF % (opt)"
          className="w-24 h-9 rounded-xl border border-line bg-canvas px-2.5 text-xs font-mono text-ink"
        />
        <Button type="submit" variant="primary" size="sm">
          <Plus className="h-3.5 w-3.5" />
          Log
        </Button>
      </form>

      {/* Weight History */}
      <div className="divide-y divide-line">
        {[...bodyMetrics].reverse().slice(0, 4).map((bm) => (
          <div key={bm.id} className="flex items-center justify-between py-2 text-xs">
            <span className="text-ink-muted">{formatDateShort(bm.recorded_at)}</span>
            <span className="font-mono font-bold text-ink tabular-nums">
              {kgToDisplay(bm.body_weight_kg, unit)} {unitLabel(unit)}
              {bm.body_fat_pct ? (
                <span className="ml-2 text-ink-muted font-normal">{bm.body_fat_pct}% BF</span>
              ) : null}
            </span>
          </div>
        ))}
      </div>

      {/* Private Progress Photos */}
      <div className="border-t border-line pt-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-xs font-bold text-ink inline-flex items-center gap-1.5">
            <Camera className="h-3.5 w-3.5 text-emerald-400" />
            Private Photos ({progressPhotos.length})
          </span>
          <div className="flex items-center gap-1.5">
            <select
              value={poseLabel}
              onChange={(e) => setPoseLabel(e.target.value)}
              className="h-7 rounded-lg border border-line bg-canvas px-2 text-[10px] font-bold text-ink"
            >
              <option>Front</option>
              <option>Side</option>
              <option>Back</option>
            </select>
            <button
              type="button"
              onClick={() => setBlurPhotos(!blurPhotos)}
              className="h-7 px-2 rounded-lg border border-line bg-surface-elevated text-[10px] font-bold text-ink-secondary inline-flex items-center gap-1"
            >
              {blurPhotos ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
              {blurPhotos ? 'Reveal' : 'Hide'}
            </button>
            <Button
              variant="secondary"
              size="sm"
              className="h-7 px-2.5 text-[10px]"
              onClick={() => fileRef.current?.click()}
            >
              <Plus className="h-3 w-3" />
              Add
            </Button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoUpload}
            className="hidden"
          />
        </div>

        {progressPhotos.length === 0 ? (
          <p className="text-[11px] text-ink-muted py-2">
            Stored strictly locally in Demo Mode, or in the private owner-only Supabase bucket <code className="font-mono">progress-photos</code>.
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {progressPhotos.map((ph) => (
              <div
                key={ph.id}
                className="relative group overflow-hidden rounded-xl border border-line bg-canvas aspect-[3/4]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={ph.preview_url}
                  alt={ph.pose_label}
                  className={`h-full w-full object-cover transition-all ${
                    blurPhotos ? 'blur-lg scale-110' : ''
                  }`}
                />
                <div className="absolute bottom-0 inset-x-0 bg-black/70 px-1.5 py-1 text-[9px] font-bold text-white flex items-center justify-between">
                  <span>{ph.pose_label}</span>
                  <button
                    type="button"
                    onClick={() => deleteProgressPhoto(ph.id)}
                    className="text-rose-400 hover:text-rose-300"
                    aria-label="Delete photo"
                  >
                    <Trash2 className="h-2.5 w-2.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
