# Faith & Wellness Challenge — Phase 1 (Foundation)

Thompson Family weight-loss & wellness tracker. This is **Phase 1** of the
build plan: household/profile setup, PIN-protected profiles with a required
signup photo, and the admin PIN-reset flow. Later phases (daily habits,
weight chart, meal/workout libraries, leaderboards, Versus, recap
animations, etc.) build on top of this foundation.

## What's working right now

- **Profile picker** (`/`) — shows every family member's avatar; tap one to unlock it
- **Signup** (`/signup`) — create a profile; a photo upload is *required*, no empty avatars
- **PIN unlock** (`/profiles/[id]/unlock`) — 4-digit PIN to open a profile's session
- **Forgot PIN?** — logs a request and (if configured) emails the admin
- **Admin screen** (`/admin`) — visible only to the admin profile (automatically, the first person who signs up); shows pending PIN-reset requests with a one-tap "Reset PIN" that lets that family member set a new PIN on their next unlock attempt
- **Trophy badge styling** on avatars (gold/silver/bronze/green ring) — wired up and ready, defaults to green until the Leaderboards phase computes real ranks

## Tech stack

Next.js 16 (App Router) · Postgres via Neon (Vercel's Postgres integration) · Vercel Blob for photo storage · bcrypt for PIN hashing · a signed, httpOnly cookie for session state (lightweight — appropriate for a family app, not meant to withstand real attack).

## Deploying to Vercel

1. **Push this to a GitHub repo**, then import it in Vercel ("Add New… → Project").
2. **Connect a Postgres database**: in the project's **Storage** tab → *Create Database* → Postgres (Neon). This sets `DATABASE_URL` automatically.
3. **Connect Blob storage**: Storage tab → *Create Database* → Blob. This sets `BLOB_READ_WRITE_TOKEN` automatically.
4. **Run the schema**: open the new Postgres database's query console (or connect with `psql`) and run everything in `db/schema.sql`.
5. **Set `SESSION_SECRET`**: in Project Settings → Environment Variables, add `SESSION_SECRET` with any long random value (e.g. output of `openssl rand -hex 32`).
6. *(Optional, for PIN-reset emails)* Sign up for [Resend](https://resend.com) (free tier is plenty for a family), set `RESEND_API_KEY` and `ADMIN_EMAIL` (Gabriel's email). Without these, reset requests still work — they just log to the server console instead of emailing, and still show up on the admin badge in-app.
7. Deploy. First person to sign up becomes the admin automatically.

## Local development

```bash
npm install
cp .env.example .env.local   # fill in DATABASE_URL, SESSION_SECRET at minimum
npm run dev
```

For local DB testing without a real Neon database, you can point
`DATABASE_URL` at any Postgres instance that speaks the Neon HTTP/WS
protocol, or temporarily swap `lib/db.ts` to use the standard `pg` driver
against a local Postgres — just don't ship that swap.

## What's next (Phase 2+)

See the full build plan doc for the complete roadmap: daily habits (weigh-in, water, workouts, devotion), the weight chart with 1%-milestone celebrations, the shared meal/workout libraries, daily verses, leaderboards + trophy pot, the Versus head-to-head screen, Monday/monthly recaps, the photo carousel, and the Cheer Wall.
