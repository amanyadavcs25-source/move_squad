'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  Users,
  Plus,
  TrendingUp,
  User,
} from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { useAppStore } from '@/lib/store/useAppStore';

const LEFT_TABS = [
  { href: '/', label: 'Feed', icon: Activity },
  { href: '/clubs', label: 'Clubs', icon: Users },
];

const RIGHT_TABS = [
  { href: '/progress', label: 'Progress', icon: TrendingUp },
  { href: '/profile', label: 'Profile', icon: User },
];

export function BottomNav() {
  const pathname = usePathname();
  const activeWorkout = useAppStore((s) => s.activeWorkout);

  const renderTab = (tab: { href: string; label: string; icon: React.ElementType }) => {
    const Icon = tab.icon;
    const isActive =
      tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href);

    return (
      <Link
        key={tab.href}
        href={tab.href}
        className={cn(
          'flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[10px] font-semibold tracking-tight transition-colors',
          isActive ? 'text-accent' : 'text-ink-muted hover:text-ink'
        )}
      >
        <Icon className={cn('h-5 w-5', isActive && 'stroke-[2.5]')} />
        <span>{tab.label}</span>
      </Link>
    );
  };

  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-line bg-surface/95 backdrop-blur-xl safe-pb"
    >
      <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-2">
        {LEFT_TABS.map(renderTab)}

        {/* Center Record (+) CTA */}
        <div className="flex flex-1 justify-center">
          <Link
            href="/record"
            className={cn(
              'relative -mt-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground shadow-glow transition-transform active:scale-95 hover:bg-accent-hover ring-4 ring-canvas',
              activeWorkout && 'ring-accent/30'
            )}
            aria-label="Record workout"
          >
            <Plus className="h-7 w-7 stroke-[2.75]" />
            {activeWorkout && (
              <span className="absolute -top-1 -right-1 h-3.5 w-3.5 rounded-full bg-pr border-2 border-canvas" />
            )}
          </Link>
        </div>

        {RIGHT_TABS.map(renderTab)}
      </div>
    </nav>
  );
}
