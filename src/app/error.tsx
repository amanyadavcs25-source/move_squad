'use client';

import { useEffect } from 'react';
import { RotateCcw, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('VYRO route error:', error);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center gap-4 px-4">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-danger/15 border border-danger/30 text-danger">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <div>
        <h1 className="text-xl font-black text-ink">Something tripped up</h1>
        <p className="mt-1 text-xs text-ink-muted max-w-xs">
          Your workout drafts are safely cached locally. Try reloading this view.
        </p>
      </div>
      <Button variant="primary" size="md" onClick={reset}>
        <RotateCcw className="h-4 w-4" />
        Try Again
      </Button>
    </div>
  );
}
