import { cn } from '@/lib/utils/cn';

type BadgeVariant = 'default' | 'accent' | 'pr' | 'success' | 'info' | 'muted';

const styles: Record<BadgeVariant, string> = {
  default: 'bg-surface-elevated text-ink-secondary border-line',
  accent: 'bg-accent-soft text-accent border-accent/30',
  pr: 'bg-pr-soft text-pr border-pr/35',
  success: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  info: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
  muted: 'bg-surface text-ink-muted border-line',
};

export function Badge({
  children,
  variant = 'default',
  className,
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap',
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
