import Link from 'next/link';
import { ArrowLeft, FileText } from 'lucide-react';
import { Card } from '@/components/ui/Card';

export default function TermsPage() {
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
            <FileText className="h-5 w-5 text-accent" />
            Terms of Service
          </h1>
          <p className="text-xs text-ink-muted">Effective December 2026 · VYRO</p>
        </div>
      </div>

      <Card className="p-5 space-y-4 text-xs leading-relaxed text-ink-secondary">
        <section className="space-y-1">
          <h2 className="text-sm font-bold text-ink">1. Fitness Disclaimer</h2>
          <p>
            VYRO is a workout tracking and community platform. Training recommendations, estimated 1RM metrics, and performance tags are informational only and not medical advice. Train safely within your limits.
          </p>
        </section>

        <section className="space-y-1">
          <h2 className="text-sm font-bold text-ink">2. Community Conduct & Physical Events</h2>
          <p>
            Be respectful inside comments, clubs, and local meetups. Physical events hosted by users are independent community gatherings; please verify venue safety and exercise caution when meeting others.
          </p>
        </section>

        <section className="space-y-1">
          <h2 className="text-sm font-bold text-ink">3. Your Content</h2>
          <p>
            You retain ownership of all workouts, notes, routes, and photos you log. Content set to Public or Followers Only may be displayed to the corresponding VYRO community audience.
          </p>
        </section>

        <section className="space-y-1">
          <h2 className="text-sm font-bold text-ink">4. Account & Availability</h2>
          <p>
            We strive to keep VYRO fast, offline-resilient, and available. You may sign out, export your data, or stop using the service at any time.
          </p>
        </section>
      </Card>
    </div>
  );
}
