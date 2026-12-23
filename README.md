# Move Squad — Social Strength Tracking (Strava for Lifters)

A high-contrast, offline-first workout tracking and social fitness application built for **gym & strength athletes** using **Next.js 15 (App Router) + Supabase (PostgreSQL + Auth + RLS) + Zustand + Tailwind CSS**.

## Features Included (Phase 1)
- **Full Relational PostgreSQL Schema & RLS** in [`supabase/migrations/`](./supabase/migrations) covering Users/Profiles, Follows, Clubs, Exercises, Routines, Workouts, WorkoutSets (with generated Epley 1RM), PersonalRecords, GpsTrackPoints (with privacy-zone masking), Kudos, Threaded Comments, Challenges, ChallengeParticipants, and strictly private BodyMetrics.
- **Auth & Demo Mode**: Supabase Email/Password + Google/Apple OAuth ready. If `.env.local` is not configured, Move Squad automatically boots in **local-first Demo Mode** with realistic seed data persisted in `localStorage`.
- **Fast One-Handed Active Workout Logger**: Log sets, reps, weight (`kg`/`lbs`), set types (`W` Warm-up, Working, `D` Drop, `F` Failure), RPE/RIR, previous-session reference, live PR detection badges, and a floating configurable **Rest Timer** with audio chime & browser notification support.
- **Exercise Library & Routine Builder**: Search/filter 35+ built-in exercises by muscle & equipment, create custom exercises, and build reusable workout splits.
- **Strava-Style Social Feed**: `Following` & `Global` feeds, rich lift summary cards, privacy toggles (`Public` / `Followers` / `Private`), optimistic one-tap **Kudos**, sharing, and **threaded comments**.
- **Profile & Social Graph**: Stats grid, weekly streak, PR showcase, trophy case, followers/following lists, and athlete search.
- **High-Contrast Athletic UI**: Dark Mode default with Light Mode toggle, ember-orange accent (`#FF5C1A`), PR gold highlights (`#F5B942`), and persistent 5-tab bottom navigation (`Feed`, `Clubs`, `Record (+)`, `Progress`, `Profile`).

## Quick Start

```bash
cd /Users/amanyadav/.gemini/antigravity/scratch/ironlog
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The app works immediately in **Demo Mode** without any backend setup!

### Connect Live Supabase Backend (Optional)
1. Create a Supabase project and run:
   - `supabase/migrations/20261223000001_initial_schema.sql`
   - `supabase/migrations/20261223000002_rls_policies.sql`
   - `supabase/migrations/20261223000003_gps_phase2_helpers.sql`
   - `supabase/migrations/20261223000004_clubs_challenges_phase3.sql`
   - `supabase/migrations/20261223000005_analytics_phase4.sql`
   - `supabase/seed.sql`
2. Copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Enable Google / Apple providers in **Supabase Dashboard → Authentication → Providers**.
4. Create Storage buckets: `avatars` (public), `workout-photos` (public), `progress-photos` (private).

## Scripts
- `npm run dev` — Start local dev server
- `npm run build` — Production build
- `npm run typecheck` — TypeScript check
- `npm run lint` — ESLint check

See [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) and [`docs/IMPLEMENTATION_PLAN.md`](./docs/IMPLEMENTATION_PLAN.md) for full architecture and roadmap details.
