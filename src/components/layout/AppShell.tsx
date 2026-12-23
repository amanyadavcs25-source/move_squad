'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { WifiOff, CloudUpload } from 'lucide-react';
import { TopBar } from './TopBar';
import { BottomNav } from './BottomNav';
import { AuthSessionSync } from '@/components/auth/AuthSessionSync';
import { AuthPanel } from '@/components/auth/AuthPanel';
import { OnboardingModal } from '@/components/onboarding/OnboardingModal';
import { PublicProfileModal } from '@/components/profile/PublicProfileModal';
import { VyroMark } from '@/components/ui/VyroLogo';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { useAppStore } from '@/lib/store/useAppStore';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const theme = useAppStore((s) => s.theme);
  const isOnline = useAppStore((s) => s.isOnline);
  const setOnline = useAppStore((s) => s.setOnline);
  const pendingSyncIds = useAppStore((s) => s.pendingSyncIds);
  const flushPendingSyncQueue = useAppStore((s) => s.flushPendingSyncQueue);
  const authUser = useAppStore((s) => s.authUser);
  const authChecked = useAppStore((s) => s.authChecked);
  const demoPreviewAllowed = useAppStore((s) => s.demoPreviewAllowed);
  const toastMessage = useAppStore((s) => s.toastMessage);
  const clearToast = useAppStore((s) => s.clearToast);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (!toastMessage) return;
    const id = setTimeout(() => clearToast(), 2400);
    return () => clearTimeout(id);
  }, [toastMessage, clearToast]);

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

  const isPublicRoute =
    pathname.startsWith('/auth') ||
    pathname.startsWith('/privacy') ||
    pathname.startsWith('/terms');
  const needsSignInGate =
    mounted &&
    isSupabaseConfigured &&
    authChecked &&
    !authUser &&
    !demoPreviewAllowed &&
    !isPublicRoute;

  const isCheckingAuth =
    mounted && isSupabaseConfigured && !authChecked && !isPublicRoute;

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <AuthSessionSync />

      {isCheckingAuth ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface border border-line shadow-glow animate-pulse">
            <VyroMark className="h-8 w-8" />
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-ink-muted">
            VYRO · Move with purpose
          </p>
        </div>
      ) : needsSignInGate ? (
        <main className="mx-auto w-full max-w-2xl flex-1 flex items-center justify-center px-4 py-10">
          <AuthPanel />
        </main>
      ) : (
        <>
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
          <OnboardingModal />
          <PublicProfileModal />
          {toastMessage && (
            <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[70] rounded-full border border-accent/40 bg-surface/95 px-4 py-2 text-xs font-bold text-ink shadow-glow backdrop-blur-xl pointer-events-none whitespace-nowrap">
              <span className="inline-block h-2 w-2 rounded-full bg-accent mr-2 align-middle" />
              {toastMessage}
            </div>
          )}
        </>
      )}
    </div>
  );
}
