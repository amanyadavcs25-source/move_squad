'use client';

import { useEffect, useState } from 'react';
import { WifiOff, CloudUpload } from 'lucide-react';
import { TopBar } from './TopBar';
import { BottomNav } from './BottomNav';
import { AuthSessionSync } from '@/components/auth/AuthSessionSync';
import { useAppStore } from '@/lib/store/useAppStore';

export function AppShell({ children }: { children: React.ReactNode }) {
  const theme = useAppStore((s) => s.theme);
  const isOnline = useAppStore((s) => s.isOnline);
  const setOnline = useAppStore((s) => s.setOnline);
  const pendingSyncIds = useAppStore((s) => s.pendingSyncIds);
  const flushPendingSyncQueue = useAppStore((s) => s.flushPendingSyncQueue);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Sync dark/light class onto <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Offline-first network detection + automatic sync queue drain
  useEffect(() => {
    const updateStatus = () => {
      const online = navigator.onLine;
      setOnline(online);
      if (online) {
        void flushPendingSyncQueue();
      }
    };

    updateStatus();
    window.addEventListener('online', updateStatus);
    window.addEventListener('offline', updateStatus);
    return () => {
      window.removeEventListener('online', updateStatus);
      window.removeEventListener('offline', updateStatus);
    };
  }, [setOnline, flushPendingSyncQueue]);

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <AuthSessionSync />
      <TopBar />

      {mounted && (!isOnline || pendingSyncIds.length > 0) && (
        <div className="mx-auto w-full max-w-2xl px-4 pt-3">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-400">
            <div className="flex items-center gap-2">
              {!isOnline ? (
                <WifiOff className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <CloudUpload className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>
                {!isOnline
                  ? 'Offline Mode — workouts auto-save locally and sync when back online.'
                  : `${pendingSyncIds.length} workout(s) queued for sync.`}
              </span>
            </div>
            {isOnline && pendingSyncIds.length > 0 && (
              <button
                onClick={() => void flushPendingSyncQueue()}
                className="underline font-semibold hover:text-amber-300"
              >
                Sync now
              </button>
            )}
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-4 pb-28">
        {children}
      </main>

      <BottomNav />
    </div>
  );
}
