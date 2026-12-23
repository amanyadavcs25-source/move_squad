'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Lock, ArrowRight, ShieldCheck } from 'lucide-react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { useAppStore } from '@/lib/store/useAppStore';
import { VyroMark } from '@/components/ui/VyroLogo';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export function AuthPanel() {
  const router = useRouter();
  const setDemoPreviewAllowed = useAppStore((s) => s.setDemoPreviewAllowed);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [status, setStatus] = useState<{ type: 'error' | 'success'; msg: string } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('error') === 'oauth_callback_failed') {
      setStatus({
        type: 'error',
        msg: 'Google sign-in did not complete. Check your Supabase Redirect URLs and try again.',
      });
    }
  }, []);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    const supabase = createClient();

    if (!supabase) {
      setStatus({
        type: 'success',
        msg: 'Running in local Demo Mode — add Supabase env vars in .env.local to enable live Auth.',
      });
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: displayName || email.split('@')[0] },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) throw error;
        setStatus({
          type: 'success',
          msg: 'Check your email to confirm your VYRO account!',
        });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push('/');
      }
    } catch (err) {
      setStatus({
        type: 'error',
        msg: err instanceof Error ? err.message : 'Authentication failed.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: 'google') => {
    const supabase = createClient();
    if (!supabase) {
      setStatus({
        type: 'success',
        msg: 'Google OAuth is wired up! Configure Supabase credentials in .env.local to activate.',
      });
      return;
    }

    await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  };

  return (
    <div className="max-w-md mx-auto space-y-4 py-4">
      <div className="text-center space-y-2.5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-surface border border-line shadow-glow">
          <VyroMark className="h-8 w-8" />
        </div>
        <div>
          <h1 className="text-2xl font-black tracking-[0.06em] uppercase text-ink">
            {mode === 'signin' ? (
              <>VY<span className="text-accent">RO</span></>
            ) : (
              'Join VYRO'
            )}
          </h1>
          <p className="mt-1 text-xs font-bold uppercase tracking-[0.14em] text-accent">
            Move with purpose.
          </p>
        </div>
        <p className="text-xs text-ink-muted">
          Train. Track. Connect. Evolve. — Your fitness life, connected.
        </p>
        {!isSupabaseConfigured && (
          <Badge variant="pr">
            <ShieldCheck className="h-3 w-3" />
            Offline Demo Mode Active
          </Badge>
        )}
      </div>

      <Card className="p-5 space-y-4">
        {/* OAuth Providers */}
        <div className="space-y-2">
          <Button
            variant="secondary"
            size="lg"
            className="w-full"
            onClick={() => void handleOAuth('google')}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.07H2.18a11 11 0 0 0 0 9.86l3.66-2.83z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Continue with Google
          </Button>
        </div>

        <div className="relative text-center">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-line" />
          </div>
          <span className="relative bg-surface px-2 text-[10px] font-bold uppercase text-ink-muted">
            Or Email
          </span>
        </div>

        <form onSubmit={handleEmailAuth} className="space-y-3">
          {mode === 'signup' && (
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Display Name"
              className="w-full h-10 rounded-xl border border-line bg-canvas px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent/60"
            />
          )}

          <div className="relative">
            <Mail className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="athlete@vyro.app"
              className="w-full h-10 rounded-xl border border-line bg-canvas pl-9 pr-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent/60"
            />
          </div>

          <div className="relative">
            <Lock className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 6 chars)"
              className="w-full h-10 rounded-xl border border-line bg-canvas pl-9 pr-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent/60"
            />
          </div>

          {status && (
            <p
              className={`rounded-xl border px-3 py-2 text-xs ${
                status.type === 'error'
                  ? 'border-danger/40 bg-danger/10 text-danger'
                  : 'border-pr/40 bg-pr-soft text-pr'
              }`}
            >
              {status.msg}
            </p>
          )}

          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
            {mode === 'signin' ? 'Sign In' : 'Create Account'}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <div className="flex items-center justify-between text-xs pt-1">
          <button
            onClick={() => {
              setMode(mode === 'signin' ? 'signup' : 'signin');
              setStatus(null);
            }}
            className="font-semibold text-ink-secondary hover:text-accent"
          >
            {mode === 'signin' ? 'Need an account? Sign up' : 'Already have an account? Sign in'}
          </button>
          <button
            onClick={() => {
              setDemoPreviewAllowed(true);
              router.push('/');
            }}
            className="font-bold text-accent hover:underline"
          >
            Preview Demo →
          </button>
        </div>
      </Card>

      <p className="text-center text-[11px] text-ink-muted">
        By continuing, you agree to VYRO&apos;s{' '}
        <Link href="/terms" className="underline hover:text-accent">
          Terms
        </Link>{' '}
        and{' '}
        <Link href="/privacy" className="underline hover:text-accent">
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  );
}
