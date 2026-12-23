# Move Squad Architecture Overview

Move Squad is a Strava-inspired social workout tracking platform engineered specifically for **gym and strength athletes**, built on **Next.js 15 (App Router) + Supabase (PostgreSQL, Auth, RLS, Storage) + Zustand**.

## 1. High-Level Layers

- **App Router Pages (`src/app/`)**: Server/Client route boundaries aligned with the 5-tab athletic navigation (`Feed`, `Clubs`, `Record (+)`, `Progress`, `Profile`), plus dedicated routes for `Routines`, `Exercises`, and `Auth`.
- **Feature UI Components (`src/components/`)**: Clean separation of layout (`AppShell`, `TopBar`, `BottomNav`), feed (`FeedView`, `WorkoutCard`, `CommentsDrawer`), active workout logger (`ActiveWorkoutLogger`, `RestTimerBar`, `ExercisePickerModal`, `FinishWorkoutModal`, `RoutineBuilder`), profile (`ProfileView`, `FollowListModal`), and auth (`AuthPanel`).
- **State & Offline Persistence (`src/lib/store/useAppStore.ts`)**: Zustand store persisted to `localStorage` with optimistic updates for set logging, Kudos toggling, threaded comments, follows, and custom exercises. Active workouts are auto-saved on every keystroke/check so basement gyms with poor Wi-Fi never drop progress.
- **API / Service Layer (`src/lib/services/`)**: Typed repositories abstracting Supabase PostgreSQL queries & mutations from UI components. When `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` are absent, Move Squad seamlessly boots into local-first **Demo Mode** using realistic strength-athlete seed data.
- **Database & Security (`supabase/migrations/`)**: Normalized relational PostgreSQL schema with automatic Epley e1RM generated columns, aggregate triggers, fuzzy trigram search indexes, GPS privacy-zone masking, and strict Row-Level Security (RLS) policies on every table.

## 2. Offline-First Sync Strategy (Poor Gym Wi-Fi)

1. Every active workout generates a deterministic `client_id` (UUID).
2. All set mutations commit immediately to Zustand + `localStorage` (`move-squad-storage-v4`).
3. On workout finish:
   - If online and authenticated with Supabase, `workoutService.syncWorkout()` upserts the workout using `ON CONFLICT (user_id, client_id)`.
   - If offline, the workout is pushed onto `pendingSyncQueue` and displayed with an amber "Queued for sync" indicator.
   - An online event listener (`window.addEventListener('online', ...)`) drains the queue safely with idempotent `client_id` writes.

## 3. Privacy & Security Model

- **Workouts**: `public` | `followers` | `private`, enforced both in UI queries and via PostgreSQL `SECURITY DEFINER` function `public.can_view_workout()`.
- **GPS Privacy Zones**: Points recorded inside a user's configured start/end radius (`gps_privacy_radius_m`) are flagged `is_privacy_masked = TRUE`. RLS blocks non-owners from ever selecting masked coordinates from `gps_track_points`.
- **Body Metrics & Progress Photos**: `body_metrics` has owner-only `SELECT/INSERT/UPDATE/DELETE` RLS policies; the `progress-photos` Storage bucket enforces `{auth.uid()}/*` folder scoping.
- **Optimistic UI Rollbacks**: Kudos and Follow toggles update state immediately in <16ms and automatically roll back if a Supabase mutation returns an error.
