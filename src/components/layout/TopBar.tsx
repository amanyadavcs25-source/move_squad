'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Flame,
  Moon,
  Sun,
  Dumbbell,
  ShieldCheck,
  Bell,
  Trophy,
  MessageSquare,
  UserPlus,
  HelpCircle,
} from 'lucide-react';
import { VyroMark } from '@/components/ui/VyroLogo';
import { useAppStore } from '@/lib/store/useAppStore';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { formatRelativeTime } from '@/lib/utils/format';
import { cn } from '@/lib/utils/cn';

export function TopBar() {
  const [notifOpen, setNotifOpen] = useState(false);

  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const activeWorkout = useAppStore((s) => s.activeWorkout);
  const authUser = useAppStore((s) => s.authUser);
  const profile = useAppStore((s) => s.getCurrentProfile());
  const toggleUnitSystem = useAppStore((s) => s.toggleUnitSystem);
  const notifications = useAppStore((s) => s.notifications);
  const markNotificationsRead = useAppStore((s) => s.markNotificationsRead);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleToggleNotif = () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next && unreadCount > 0) {
      markNotificationsRead();
    }
  };

  const renderIcon = (type: string) => {
    if (type === 'trophy') return <Trophy className="h-3.5 w-3.5 text-pr" />;
    if (type === 'comment' || type === 'reply') return <MessageSquare className="h-3.5 w-3.5 text-sky-400" />;
    if (type === 'follow') return <UserPlus className="h-3.5 w-3.5 text-emerald-400" />;
    return <Flame className="h-3.5 w-3.5 text-accent fill-current" />;
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4 relative">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-surface-elevated border border-line group-hover:border-accent/50 transition-colors">
            <VyroMark className="h-5 w-5" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-[15px] font-black tracking-[0.08em] uppercase text-ink">
              VY<span className="text-accent">RO</span>
            </span>
            <span className="text-[9px] font-medium text-ink-muted tracking-[0.12em] uppercase">
              Move with purpose
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-1.5">
          {!isSupabaseConfigured && (
            <Link
              href="/auth"
              className="hidden sm:inline-flex items-center gap-1 rounded-full border border-pr/30 bg-pr-soft px-2.5 py-1 text-[10px] font-semibold text-pr hover:bg-pr/20 transition-colors"
              title="Running with local offline persistence"
            >
              <ShieldCheck className="h-3 w-3" />
              Demo Mode
            </Link>
          )}

          {isSupabaseConfigured && !authUser && (
            <Link
              href="/auth"
              className="inline-flex items-center rounded-lg bg-accent px-2.5 h-8 text-[11px] font-bold text-accent-foreground hover:bg-accent-hover transition-colors"
            >
              Sign In
            </Link>
          )}

          {activeWorkout && (
            <Link
              href="/record"
              className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft border border-accent/40 px-2.5 py-1 text-[11px] font-bold text-accent animate-pulse"
            >
              <Dumbbell className="h-3 w-3" />
              Live
            </Link>
          )}

          <button
            onClick={toggleUnitSystem}
            className="h-8 rounded-lg border border-line bg-surface px-2.5 text-[11px] font-bold uppercase text-ink-secondary hover:text-ink hover:bg-surface-elevated transition-colors"
            title="Toggle weight units (kg / lbs)"
          >
            {profile.preferred_unit === 'metric' ? 'KG' : 'LBS'}
          </button>

          <div className="relative">
            <button
              onClick={handleToggleNotif}
              className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-secondary hover:text-ink hover:bg-surface-elevated transition-colors"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 text-[9px] font-black text-accent-foreground">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl border border-line bg-surface shadow-2xl overflow-hidden z-50">
                <div className="flex items-center justify-between border-b border-line px-3.5 py-2.5">
                  <span className="text-xs font-extrabold text-ink">Notifications</span>
                  <button
                    onClick={() => setNotifOpen(false)}
                    className="text-[11px] font-semibold text-ink-muted hover:text-ink"
                  >
                    Close
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-line">
                  {notifications.length === 0 ? (
                    <p className="p-6 text-center text-xs text-ink-muted">
                      All caught up!
                    </p>
                  ) : (
                    notifications.map((n) => (
                      <Link
                        key={n.id}
                        href={n.target_url}
                        onClick={() => setNotifOpen(false)}
                        className="flex items-start gap-2.5 px-3.5 py-3 hover:bg-surface-elevated/70 transition-colors"
                      >
                        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-elevated border border-line">
                          {renderIcon(n.type)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-ink leading-snug">
                            {n.title}
                          </p>
                          <p className="text-[11px] text-ink-secondary leading-snug mt-0.5">
                            {n.body}
                          </p>
                          <p className="text-[10px] text-ink-muted mt-1">
                            {formatRelativeTime(n.created_at)}
                          </p>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <Link
            href="/help"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-secondary hover:text-accent hover:bg-surface-elevated transition-colors"
            aria-label="Help Center"
            title="Help & Support"
          >
            <HelpCircle className="h-4 w-4" />
          </Link>

          <button
            onClick={toggleTheme}
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-secondary hover:text-ink hover:bg-surface-elevated transition-colors'
            )}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
