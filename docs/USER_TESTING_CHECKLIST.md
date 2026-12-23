# Move Squad — Live User Testing Checklist (Railway + Supabase + Google Auth)

Complete these 5 checks in order so real testers can sign in with Google on your live Railway link.

## 1. Run Database Migrations in Supabase (`hmkwbiiglvjffrokvwkh`)
Open **Supabase → SQL Editor** and run in exact order:
1. `supabase/migrations/20261223000001_initial_schema.sql`
2. `supabase/migrations/20261223000002_rls_policies.sql`
3. `supabase/migrations/20261223000003_gps_phase2_helpers.sql`
4. `supabase/migrations/20261223000004_clubs_challenges_phase3.sql`
5. `supabase/migrations/20261223000005_analytics_phase4.sql`
6. `supabase/seed.sql`

## 2. Configure Google Cloud Console (`MooveSquad`)
- **OAuth Consent Screen / Google Auth Platform → Audience**:
  - Either add every tester's Gmail under **Test users**, **OR** click **Publish app** (without publishing, external testers see *"Access blocked: app has not completed Google verification"*).
- **Clients → Web application**:
  - **Authorized JavaScript origins**:
    - `https://<your-app>.up.railway.app`
    - `http://localhost:3000`
  - **Authorized redirect URIs**:
    - `https://hmkwbiiglvjffrokvwkh.supabase.co/auth/v1/callback`

## 3. Enable Google in Supabase Auth
- **Authentication → Sign In / Providers → Google**: Toggle **ON**, paste **Client ID** + **Client Secret**, click **Save**.
- **Authentication → URL Configuration**:
  - **Site URL**: `https://<your-app>.up.railway.app`
  - **Redirect URLs**:
    - `https://<your-app>.up.railway.app/auth/callback`
    - `http://localhost:3000/auth/callback`

## 4. Set Railway Variables & Redeploy
Under **Railway → your service → Variables**, add:
```env
NEXT_PUBLIC_SUPABASE_URL=https://hmkwbiiglvjffrokvwkh.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key-from-Supabase-Settings-API>
NEXT_PUBLIC_SITE_URL=https://<your-app>.up.railway.app
```
Then click **Redeploy** *(required because `NEXT_PUBLIC_*` variables are baked in during Docker build)*.

## 5. Smoke Test With 2 Testers
1. Open `https://<your-app>.up.railway.app/auth` → click **Continue with Google**.
2. Confirm redirect lands back on `/` and **Profile** shows the tester's **real Google name, avatar, `Live` indicator, and `Sign Out` button**.
3. Check **Supabase → Table Editor → `profiles`** to verify the row was auto-created by `handle_new_user()`.
4. Log one workout in **Record (+)** → verify it appears in **Supabase → `workouts`** and on the feed.
