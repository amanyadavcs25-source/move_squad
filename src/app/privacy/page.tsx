import Link from 'next/link';
import { ArrowLeft, Shield } from 'lucide-react';
import { Card } from '@/components/ui/Card';

export default function PrivacyPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5">
        <Link
          href="/help"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-secondary hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-xl font-black text-ink flex items-center gap-2">
            <Shield className="h-5 w-5 text-accent" />
            Privacy Policy
          </h1>
          <p className="text-xs text-ink-muted">Effective December 2026 · VYRO</p>
        </div>
      </div>

      <Card className="p-5 space-y-4 text-xs leading-relaxed text-ink-secondary">
        <section className="space-y-1">
          <h2 className="text-sm font-bold text-ink">1. Information We Collect</h2>
          <p>
            When you sign in with Google or email, VYRO stores your basic profile (name, email, avatar), logged workouts, exercises, clubs, events RSVPs, and optional cardio GPS routes.
          </p>
        </section>

        <section className="space-y-1">
          <h2 className="text-sm font-bold text-ink">2. GPS Privacy Zones</h2>
          <p>
            When enabled, coordinates within your configured radius of a route&apos;s start and end points are masked at the database level so other athletes cannot see your home or gym address.
          </p>
        </section>

        <section className="space-y-1">
          <h2 className="text-sm font-bold text-ink">3. Private Body Metrics & Photos</h2>
          <p>
            Body weight logs and progress photos are strictly private to your account, protected by owner-only Row-Level Security (RLS) policies and never shown on public feeds or club leaderboards.
          </p>
        </section>

        <section className="space-y-1">
          <h2 className="text-sm font-bold text-ink">4. Your Control & Data Export</h2>
          <p>
            You control visibility on every workout (Public, Followers Only, or Private), can delete individual workouts anytime, and can export your full training history as JSON from Profile settings.
          </p>
        </section>

        <section className="space-y-1">
          <h2 className="text-sm font-bold text-ink">5. Third-Party Services</h2>
          <p>
            Authentication and database storage are powered by Supabase. Google OAuth is used solely to verify your identity and populate your profile name and avatar. We never sell your personal data.
          </p>
        </section>
      </Card>
    </div>
  );
}
