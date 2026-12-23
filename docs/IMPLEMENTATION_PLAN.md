# Move Squad — Phased Implementation Plan

## Phase 1 — Core Foundation (Delivered in This Repo)
- **Database Schema & RLS**: Full normalized PostgreSQL schema covering all 14+ tables (profiles, follows, clubs, club_members, exercises, routines, routine_exercises, workouts, workout_exercises, workout_sets, personal_records, gps_track_points, kudos, comments, challenges, challenge_participants, body_metrics), trigram search indexes, generated Epley e1RM columns, aggregate triggers, views, and strict RLS policies.
- **Auth & Profiles**: Email/password and Google/Apple OAuth integration via `@supabase/ssr` + PKCE callback handler, plus frictionless local-first Demo Mode fallback. Profile view with avatar, bio, stats grid, weekly streak, PR showcase, trophy case, unit toggle (kg/lbs), visibility defaults, and GPS privacy zone settings.
- **Social Graph**: Follow/unfollow toggles, followers/following lists, and athlete search modal.
- **Strength & Gym Logging Engine**:
  - Searchable Exercise Library filterable by primary muscle group & equipment, plus custom exercise creation.
  - Routine Builder to create, save, and launch workout splits.
  - Fast, one-handed Active Workout Logger with set types (`warmup`, `working`, `drop`, `failure`), RPE/RIR, previous-session reference ("Last time: 100kg × 5"), automatic live PR detection badges (Weight / e1RM / Volume), and offline-first auto-save.
  - Sticky floating configurable Rest Timer with +/-15s controls, Web Audio chime, and optional browser notifications.
- **Strava-Style Activity Feed**: Chronological `Following` and `Global` feed tabs, rich strength workout cards (top lifts, total tonnage, working sets, PR badges, visibility indicator), optimistic one-tap Kudos button with counter, share link action, and threaded comments drawer.
- **Design System**: High-contrast athletic Dark Mode default (`#0A0B0E` canvas, `#FF5C1A` ember accent, `#F5B942` PR gold), Light Mode toggle, and 5-tab mobile-first bottom navigation bar (`Feed`, `Clubs`, `Record (+)`, `Progress`, `Profile`).

## Phase 2 — Cardio & GPS Tracking Engine
- Geolocation API recorder (`watchPosition`) with real-time duration, distance (Haversine), current/average pace, km splits, and elevation gain.
- Interactive route polyline rendering with Mapbox GL JS or Leaflet inside `WorkoutCard`.
- Automatic start/end GPS privacy-zone masking before persisting `gps_track_points` (`is_privacy_masked = TRUE` within `profiles.gps_privacy_radius_m`).
- Encoded polyline trimming and GPX import/export.

## Phase 3 — Clubs, Challenges & Community
- Create/join/leave clubs with club-specific activity feeds and role-based moderation (`owner`, `admin`, `member`).
- Real-time monthly challenge participation (50-Ton Volume, 20 Workouts/Month, 50km Run) powered by Supabase Postgres trigger/Edge Function rollups and `public.challenge_leaderboard` view.
- Automatic trophy awarding onto user profiles upon hitting `target_value`.
- Push notifications (Web Push / FCM) for Kudos, replies, follows, and club challenges.

## Phase 4 — Deep Analytics & Body Metrics
- Recharts / Visx trend graphs: weekly/monthly tonnage, frequency heatmap, and distance/pace progression.
- Interactive muscle recovery / split distribution body map fed by `public.user_weekly_muscle_sets`.
- Per-exercise Estimated 1RM (Epley) and max weight progression charts.
- Strictly private Body Metrics log with signed Supabase Storage URLs for `progress-photos`.
