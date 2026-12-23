# Move Squad — Cloud Deployment Guide (Railway + Supabase)

This guide deploys **Move Squad** (Next.js 15 App Router) to **Railway** using the included multi-stage `Dockerfile` and `railway.json`, backed by **Supabase** (PostgreSQL + RLS + Auth + Storage).

---

## Step 1: Set Up Supabase Cloud Backend (Optional — Demo Mode Works Without It)

1. Create a project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run these files in exact order:
   1. `supabase/migrations/20261223000001_initial_schema.sql`
   2. `supabase/migrations/20261223000002_rls_policies.sql`
   3. `supabase/migrations/20261223000003_gps_phase2_helpers.sql`
   4. `supabase/migrations/20261223000004_clubs_challenges_phase3.sql`
   5. `supabase/migrations/20261223000005_analytics_phase4.sql`
   6. `supabase/seed.sql`
3. In **Storage**, create 3 buckets:
   - `avatars` (**Public**)
   - `workout-photos` (**Public**)
   - `progress-photos` (**Private** — enforce `{auth.uid()}/*` policy from `rls_policies.sql`)
4. Copy from **Settings → API**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

---

## Step 2: Deploy to Railway

### Option A — Deploy via GitHub (Recommended)
1. Push this project to GitHub:
   ```bash
   cd /Users/amanyadav/.gemini/antigravity/scratch/ironlog
   git init
   git add .
   git commit -m "Move Squad production release (Phases 1-4 + Railway Docker)"
   git branch -M main
   git remote add origin https://github.com/<your-username>/ironlog.git
   git push -u origin main
   ```
2. Open [railway.com/new](https://railway.com/new) → **Deploy from GitHub repo** → select `ironlog`.
3. Railway automatically detects `railway.json` and builds using the `Dockerfile` (`output: 'standalone'`), with zero-downtime health checks at `/api/health`.
4. Under **Variables**, add (optional for Demo Mode; required for live Auth/DB):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` (your generated `https://<service>.up.railway.app` domain)
   - `PORT=3000` (Railway injects `PORT` automatically; `server.js` listens on `0.0.0.0:$PORT`)
5. Under **Settings → Networking**, click **Generate Domain** to get your public HTTPS URL (required for browser GPS recording & camera uploads).

### Option B — Deploy via Railway CLI
```bash
npm install -g @railway/cli
railway login
cd /Users/amanyadav/.gemini/antigravity/scratch/ironlog
railway init
railway up
railway domain
```

> **Important (Next.js `NEXT_PUBLIC_*` variables):** Because `NEXT_PUBLIC_*` vars are baked in at build time, trigger a **Redeploy** in Railway after adding or changing them so `Dockerfile` passes the updated build `ARG` values into `npm run build`.

---

## Step 3: Configure OAuth Redirect URLs (Live Auth Only)

In **Supabase Dashboard → Authentication → URL Configuration**:
- **Site URL**: `https://<your-app>.up.railway.app`
- **Redirect URLs**:
  - `https://<your-app>.up.railway.app/auth/callback`
  - `http://localhost:3000/auth/callback`

---

## Included Railway Config Files
- `Dockerfile` — 3-stage Node 20 Alpine standalone build (non-root `nextjs` user).
- `.dockerignore` — keeps Docker build context small and excludes secrets.
- `railway.json` — configures `DOCKERFILE` builder, `/api/health` healthcheck, and `ON_FAILURE` restart policy.
- `src/app/api/health/route.ts` — lightweight JSON health endpoint (`200 OK`).
- `next.config.ts` — configured with `output: 'standalone'`.
