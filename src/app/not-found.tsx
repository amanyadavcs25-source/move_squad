import Link from 'next/link';
import { VyroMark } from '@/components/ui/VyroLogo';

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center gap-4 px-4">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface border border-line shadow-glow">
        <VyroMark className="h-9 w-9" />
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
          404 · Not Found
        </p>
        <h1 className="mt-1 text-2xl font-black text-ink">Off the route.</h1>
        <p className="mt-1 text-xs text-ink-muted max-w-xs">
          That page doesn&apos;t exist or may have moved. Head back to your VYRO feed.
        </p>
      </div>
      <Link
        href="/"
        className="inline-flex h-10 items-center justify-center rounded-xl bg-accent px-5 text-xs font-bold text-accent-foreground hover:bg-accent-hover transition-colors"
      >
        Back to Feed
      </Link>
    </div>
  );
}
