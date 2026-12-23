'use client';

import { useEffect, useRef } from 'react';
import { Timer, Plus, Minus, X } from 'lucide-react';
import { useAppStore } from '@/lib/store/useAppStore';
import { formatTimer } from '@/lib/utils/format';

function playTimerChime() {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(1174.66, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {
    // Audio playback blocked or unavailable
  }
}

export function RestTimerBar() {
  const restTimer = useAppStore((s) => s.restTimer);
  const tickRestTimer = useAppStore((s) => s.tickRestTimer);
  const adjustRestTimer = useAppStore((s) => s.adjustRestTimer);
  const stopRestTimer = useAppStore((s) => s.stopRestTimer);
  const prevRunning = useRef(restTimer.isRunning);

  useEffect(() => {
    if (!restTimer.isRunning) {
      if (prevRunning.current && restTimer.remainingSeconds === 0) {
        playTimerChime();
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification('Move Squad Rest Complete', {
            body: 'Time for your next set!',
          });
        }
      }
      prevRunning.current = false;
      return;
    }

    prevRunning.current = true;
    const id = setInterval(() => tickRestTimer(), 250);
    return () => clearInterval(id);
  }, [restTimer.isRunning, restTimer.remainingSeconds, tickRestTimer]);

  if (!restTimer.isRunning) return null;

  const pct =
    restTimer.totalSeconds > 0
      ? Math.min(100, Math.max(0, (restTimer.remainingSeconds / restTimer.totalSeconds) * 100))
      : 0;

  return (
    <div className="fixed bottom-20 left-0 right-0 z-30 px-4 pointer-events-none">
      <div className="mx-auto max-w-2xl pointer-events-auto rounded-2xl border border-accent/45 bg-surface/95 backdrop-blur-xl shadow-glow overflow-hidden">
        <div className="h-1 bg-surface-elevated">
          <div
            className="h-full bg-accent transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex items-center justify-between px-3.5 py-2.5 gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Timer className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                Rest Timer
              </p>
              <p className="text-base font-black font-mono tabular-nums text-ink leading-none">
                {formatTimer(restTimer.remainingSeconds)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => adjustRestTimer(-15)}
              className="flex h-8 items-center gap-0.5 rounded-lg border border-line bg-surface-elevated px-2 text-xs font-bold text-ink hover:border-ink-muted/50"
            >
              <Minus className="h-3 w-3" />
              15s
            </button>
            <button
              onClick={() => adjustRestTimer(15)}
              className="flex h-8 items-center gap-0.5 rounded-lg border border-line bg-surface-elevated px-2 text-xs font-bold text-ink hover:border-ink-muted/50"
            >
              <Plus className="h-3 w-3" />
              15s
            </button>
            <button
              onClick={stopRestTimer}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-elevated hover:text-ink"
              aria-label="Dismiss rest timer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
