'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Dumbbell,
  Navigation,
  Users,
  Shield,
  MessageSquare,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { useAppStore } from '@/lib/store/useAppStore';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

const FAQ_ITEMS = [
  {
    category: 'Workouts & PRs',
    q: 'How does VYRO detect Personal Records (PRs)?',
    a: 'Every completed non-warmup set is automatically compared against your best historical Weight, Volume (weight × reps), and Estimated 1RM using the Epley formula: e1RM = weight × (1 + reps / 30). Beating any record immediately displays a lime PR badge.',
  },
  {
    category: 'Workouts & PRs',
    q: 'What do W, D, and F mean on the set number badge?',
    a: 'Tap any set badge inside the logger to cycle through Working (numbered), Warm-up (W — excluded from working volume), Drop Set (D), and Failure (F).',
  },
  {
    category: 'GPS & Privacy',
    q: 'How do GPS Privacy Zones protect my home or gym location?',
    a: 'When GPS Privacy Zone is enabled (in Profile → Settings or Cardio Recorder), any track coordinates within your chosen radius of your start and end points are flagged as masked. Other athletes only see the unmasked middle section of your route.',
  },
  {
    category: 'Clubs & Tags',
    q: 'How are Performance Tags assigned to club members?',
    a: 'VYRO automatically awards tags from your tracked stats: Apex Lifter (2M+ kg or 300+ workouts), 1M Club (1M+ kg), Iron Streak (20+ week streak), Consistent (10+ week streak), Hybrid Engine (100+ km + 100+ workouts), and PR Hunter (4+ tracked PRs).',
  },
  {
    category: 'Events',
    q: 'How do I find or host physical events near me?',
    a: 'Open Clubs → Events and tap "Near Me" to sort nearby gym socials, runs, and meets by distance using your device location. Tap "Host" to post your own local meetup.',
  },
  {
    category: 'Offline & Sync',
    q: 'What happens if my gym has weak Wi-Fi or zero signal?',
    a: 'Every set you log auto-saves locally on your device immediately. Finished workouts queue cleanly while offline and sync automatically as soon as your connection returns.',
  },
  {
    category: 'Account & Security',
    q: 'Are my body weight logs and progress photos private?',
    a: 'Yes. Body metrics and progress photos are strictly owner-only — protected by database-level Row-Level Security (RLS) and hidden behind a blur/reveal privacy toggle inside the Progress tab.',
  },
];

export function HelpCenter() {
  const [query, setQuery] = useState('');
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [feedback, setFeedback] = useState('');
  const [sent, setSent] = useState(false);

  const resetDemoData = useAppStore((s) => s.resetDemoData);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FAQ_ITEMS;
    return FAQ_ITEMS.filter(
      (item) =>
        item.q.toLowerCase().includes(q) ||
        item.a.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [query]);

  const handleFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedback.trim()) return;
    setSent(true);
    setFeedback('');
    setTimeout(() => setSent(false), 3500);
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-ink flex items-center gap-2">
          <HelpCircle className="h-6 w-6 text-accent" />
          Help Center
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Quick guides, privacy answers, and support for VYRO.
        </p>
      </div>

      {/* Quick Start Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { href: '/record', icon: Dumbbell, title: 'Log Strength', sub: 'Sets & PRs' },
          { href: '/record', icon: Navigation, title: 'Track GPS', sub: 'Runs & Rides' },
          { href: '/clubs', icon: Users, title: 'Join Clubs', sub: 'Ranks & Tags' },
          { href: '/events', icon: Shield, title: 'Local Events', sub: 'Meet Nearby' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.title} href={item.href}>
              <Card className="p-3 hover:border-accent/45 transition-colors h-full">
                <Icon className="h-4 w-4 text-accent mb-2" />
                <p className="text-xs font-extrabold text-ink">{item.title}</p>
                <p className="text-[10px] text-ink-muted">{item.sub}</p>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Search FAQs */}
      <div className="relative">
        <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search help topics (PRs, GPS, clubs, offline...)"
          className="w-full h-10 rounded-xl border border-line bg-surface pl-9 pr-3 text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-accent/60"
        />
      </div>

      {/* FAQ Accordion */}
      <Card className="divide-y divide-line overflow-hidden">
        {filtered.length === 0 ? (
          <p className="p-6 text-center text-xs text-ink-muted">
            No matching help articles. Send us a note below!
          </p>
        ) : (
          filtered.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-surface-elevated/50 transition-colors"
                >
                  <div className="min-w-0">
                    <Badge variant="muted" className="text-[9px] py-0 px-1.5 mb-1">
                      {item.category}
                    </Badge>
                    <p className="text-sm font-bold text-ink">{item.q}</p>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 text-accent shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-ink-muted shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <p className="px-4 pb-4 text-xs leading-relaxed text-ink-secondary">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })
        )}
      </Card>

      {/* Send Feedback / Report Issue */}
      <Card className="p-4 space-y-3">
        <h2 className="text-sm font-extrabold text-ink flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-accent" />
          Send Feedback or Report a Bug
        </h2>
        <form onSubmit={handleFeedback} className="space-y-2.5">
          <textarea
            rows={3}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Tell us what's working well or anything we should fix..."
            className="w-full rounded-xl border border-line bg-canvas p-3 text-xs text-ink resize-none focus:outline-none focus:ring-2 focus:ring-accent/60"
          />
          {sent && (
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Thanks! Your feedback was logged locally.
            </p>
          )}
          <div className="flex items-center justify-between gap-2">
            <Button type="submit" variant="primary" size="sm" disabled={!feedback.trim()}>
              Submit Feedback
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                if (confirm('Reset local demo clubs, events, and workouts to defaults?')) {
                  resetDemoData();
                }
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Local Data
            </Button>
          </div>
        </form>
      </Card>

      {/* Legal Links Footer */}
      <div className="flex items-center justify-center gap-4 text-xs text-ink-muted pt-1">
        <Link href="/privacy" className="hover:text-accent underline">
          Privacy Policy
        </Link>
        <span>•</span>
        <Link href="/terms" className="hover:text-accent underline">
          Terms of Service
        </Link>
      </div>
    </div>
  );
}
