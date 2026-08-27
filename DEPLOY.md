# Deploying to Vercel

This is a prototype. It deploys as a standard Next.js App Router project and
reuses the existing Supabase project for its database and auth.

## 1. Database

All schema lives in `supabase/migrations/`. Apply every file in order in the
Supabase **SQL Editor** (see `supabase/README.md`). At minimum, production needs
`0001`–`0008` applied. `0008` seeds an open "Current Term" enrollment period.

Nothing about the deploy touches the database automatically — migrations are
manual for this prototype.

## 2. Import the repo into Vercel

1. vercel.com → **Add New… → Project** → import
   `vicxtunes/vclass-pyhysical-attendance`.
2. Framework preset: **Next.js** (auto-detected). Build command, output dir:
   leave as default.
3. Do **not** deploy yet — set environment variables first (next step).

## 3. Environment variables (Vercel → Project → Settings → Environment Variables)

Set these for **Production** (and Preview, if you want preview deploys to work):

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | same as `.env.local` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | same as `.env.local` |
| `ATTENDANCE_TOKEN_SECRET` | a **new** 32-byte base64 string — `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `NEXT_PUBLIC_APP_URL` | your production URL, e.g. `https://vclass-physical-attendance.vercel.app` (no trailing slash) |

`SUPABASE_SERVICE_ROLE_KEY` is not required — admin actions run under the
admin's own JWT through RLS.

> `NEXT_PUBLIC_APP_URL` must exactly match the domain users hit in the browser.
> Every absolute URL (OAuth callback, QR deep link, sign-out) is built from it.
> If you add a custom domain later, update this and redeploy.

After the first deploy Vercel gives you the real `*.vercel.app` URL — if you
guessed wrong above, fix `NEXT_PUBLIC_APP_URL` and redeploy.

## 4. Supabase Auth configuration

Supabase Dashboard → **Authentication → URL Configuration**:

- **Site URL:** `https://<your-vercel-url>`
- **Redirect URLs:** add
  - `https://<your-vercel-url>/**`
  - keep the Codespaces entry (`https://*.app.github.dev/**`) if you still
    develop there

The Google provider itself needs no change — its callback is
`https://<project>.supabase.co/auth/v1/callback`, which is domain-independent.

## 5. Deploy

Push to `main` (or merge the PR) → Vercel builds and deploys automatically.

## 6. Smoke test

1. Open the production URL → redirected to `/login`.
2. Continue with Google → lands on `/onboarding`.
3. As a student: complete profile → forced to `/student/modules` → pick a
   module → dashboard.
4. Promote yourself to admin in SQL (`update public.profiles set role='admin'
   where google_email='…'`), confirm `/admin` loads.

## Notes / limitations for a real rollout

- One Supabase project serves both dev and prod — test data and real data share
  a database. Split them before this is more than a prototype.
- No custom domain, rate limiting, logging, or backups configured.
- `experimental.serverActions.allowedOrigins` in `next.config.ts` includes
  `*.vercel.app` and the host from `NEXT_PUBLIC_APP_URL`.
