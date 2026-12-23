# VYRO — Move with purpose.

*Train. Track. Connect. Evolve.* — A production-ready, Strava-inspired social fitness platform built with **Next.js 15 (App Router) + Supabase (PostgreSQL, Auth, RLS, Storage) + Zustand + Tailwind CSS**, themed in **Obsidian (`#101114`), Off-White (`#F5F5F2`), Electric Lime (`#B9F36B`), and Graphite (`#777C86`)**.

## Complete Feature Set (Final Release)
- **Auth & Live Onboarding**: Google OAuth + Email/Password via Supabase SSR with Sign-In Gate, auto profile creation, first-time onboarding modal, and automatic offline-first Demo Mode fallback.
- **Dual Workout Tracking Engine**:
  - **Strength Logger**: One-handed set logger (`Working`/`W`/`D`/`F`), RPE/RIR, previous-session reference, live PR detection (Weight / Epley e1RM / Volume), auto-triggered Rest Timer with chime/notifications, Routine Builder, and searchable Exercise Library + custom movements.
  - **Cardio & GPS Tracker**: Live `Run` / `Cycle` / `Walk` recording, Haversine distance, pace, elevation profile, km splits, GPX export, indoor Route Simulator, and RLS-enforced **GPS Privacy Zones**.
- **Social Feed & Viral Sharing**: Explore & Following feeds with sport filters, Weekly Goal SVG ring, optimistic Kudos, threaded comments, workout deletion, and **720×900 downloadable PNG Story Cards** for Instagram/WhatsApp.
- **Clubs, Leaderboards, Performance Tags & Events**: Clickable clubs with **Leaderboard** (`Score`/`Volume`/`Workouts`/`Streak`), **Members**, and **Club Feed**; automatic **Performance Tags** (`Apex Lifter`, `1M Club`, `Iron Streak`, `Consistent`, `Hybrid Engine`, `PR Hunter`); tappable **Public Athlete Profiles** with **Head-to-Head** compare and one-tap **Follow**; monthly challenges; and **Physical Events Near You** with `Near Me` distance sorting, RSVP, and Host Event modal.
- **Analytics & Private Vault**: 6-week Trend Charts, per-exercise Epley e1RM / Max Weight graphs, Muscle Recovery Heatmap, and strictly private Body Metrics + Progress Photo vault with blur/reveal shield.
- **Consumer & Production Polish**: Installable PWA (`manifest.ts` + `icon.svg`), Help Center (`/help`), Privacy Policy (`/privacy`), Terms (`/terms`), branded 404/error screens, JSON data backup export, native Railway security headers (`next.config.ts`), multi-stage `Dockerfile`, and `GET /api/health`.

## Database Setup (Supabase)
Run in **SQL Editor** in exact order:
1. `supabase/migrations/20261223000001_initial_schema.sql`
2. `supabase/migrations/20261223000002_rls_policies.sql`
3. `supabase/migrations/20261223000003_gps_phase2_helpers.sql`
4. `supabase/migrations/20261223000004_clubs_challenges_phase3.sql`
5. `supabase/migrations/20261223000005_analytics_phase4.sql`
6. `supabase/seed.sql`

## Deployment (Railway)
1. Upload the project to GitHub (`railway.json` + `Dockerfile` at repo root).
2. Add environment variables in Railway:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL`
3. Generate Domain & configure Google OAuth Callback URL in Supabase.

See [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) and [`docs/USER_TESTING_CHECKLIST.md`](./docs/USER_TESTING_CHECKLIST.md).
