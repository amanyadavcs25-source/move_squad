import { cn } from '@/lib/utils/cn';

const PALETTES = [
  'from-orange-500 to-amber-500',
  'from-sky-500 to-indigo-500',
  'from-emerald-500 to-teal-500',
  'from-rose-500 to-orange-500',
  'from-violet-500 to-fuchsia-500',
];

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function Avatar({
  name,
  src,
  size = 'md',
  className,
}: {
  name: string;
  src?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const sizeMap = {
    sm: 'h-8 w-8 text-[11px]',
    md: 'h-10 w-10 text-xs',
    lg: 'h-14 w-14 text-base',
    xl: 'h-20 w-20 text-xl',
  };

  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name}
        className={cn(
          'rounded-full object-cover border border-line shrink-0',
          sizeMap[size],
          className
        )}
      />
    );
  }

  const gradient = PALETTES[hashString(name) % PALETTES.length];
  return (
    <div
      className={cn(
        'rounded-full bg-gradient-to-br text-white font-bold flex items-center justify-center shrink-0 select-none ring-1 ring-white/10',
        gradient,
        sizeMap[size],
        className
      )}
    >
      {initials || 'MS'}
    </div>
  );
}
