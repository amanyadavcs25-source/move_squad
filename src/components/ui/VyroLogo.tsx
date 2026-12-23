import { cn } from '@/lib/utils/cn';

/** Minimal geometric VYRO "V" arrow-bolt mark in Off-White, Graphite & Electric Lime */
export function VyroMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-6 w-6 shrink-0', className)}
      aria-hidden="true"
    >
      {/* Left leg — Off-White */}
      <path d="M2 5H8.5L15.5 22L12.5 29L2 5Z" fill="#F5F5F2" />
      {/* Inner cut — Graphite */}
      <path d="M13 18.5L16.5 11.5L14.5 11.5L20 5L14.5 18.5H13Z" fill="#777C86" />
      {/* Right bolt leg — Electric Lime */}
      <path d="M12.5 29L18.5 14H15L26 2L34 5L22.5 14.5L18.5 29H12.5Z" fill="#B9F36B" />
    </svg>
  );
}
