# dontbe.online

A website that wants you to leave.

Find something to do in the real world, do it, take a photo, earn points. Built as a mobile-first React + Vite + TypeScript app with Supabase for auth, Postgres and private photo storage.

The MVP is complete and runnable. It ships with a **local demo backend** so it works with no accounts or cloud setup. Add Supabase env vars and it switches to the real backend automatically.

---

## Quick start

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

No `.env` is needed for demo mode. Accounts, completions and photos stay in the browser (localStorage + IndexedDB).

**Demo account:** `demo@dontbe.online` / `outside123` — or use the “Use the demo account” button on the sign-in page. You can also create your own local account.

> Camera access works on `localhost` and HTTPS. Use a real phone on your local network (`npm run dev` binds to `0.0.0.0`) or deploy to Vercel to test the camera properly. The UI includes a camera-app fallback for browsers that block `getUserMedia`.

---

## What is implemented

| Area | Status |
|---|---|
| Homepage, Explore, category filter, search | Done |
| Activity detail pages with instructions and points | Done |
| Email/password sign-up, sign-in, sign-out, persistent session | Done (Supabase or local demo) |
| Camera-first completion flow with permission primer, live preview, capture, review | Done |
| Fallback capture input for blocked/unsupported cameras | Done |
| Client-side compression + EXIF/location stripping | Done |
| Private photo bucket + owner access; public completion photos served only while public | Done (Supabase policies / IndexedDB in demo) |
| Per-completion public/private toggle from the completion page | Done |
| Server-awarded points, one completion per activity | Done (Postgres RPC + unique constraint) |
| Profile, history, points, avatar, privacy toggle | Done |
| Public profiles with private mode | Done |
| Shareable completion pages + native share/clipboard | Done |
| Settings, legal pages, 404 | Done |
| Responsive mobile nav | Done |
| SEO meta tags, sitemap, robots | Done |
| Crawler-facing OG previews for share links (Vercel Edge Function) | Done (`api/share.js` + bot rewrite) |
| Unit tests + Playwright e2e and visibility scripts | Done |

### Deliberately out of scope

Followers, leaderboards, maps/nearby, user-created activities, messaging, rewards, AI recommendations, meetups, streaks, push notifications, comments, likes, admin CMS, account deletion.

---

## Design direction

- **Text-only activity art.** No stock photography, no Unsplash, no AI illustrations. Activity “covers” are typographic panels built from the brand palette.
- Palette: Paper `#F5F2E9`, Ink `#20251F`, Moss `#6C805B`, Acid `#D7E56A`, Clay `#D87951`.
- Type: Space Grotesk (display), Inter (body), IBM Plex Mono (labels).
- The three-dice mark is **logo only** (header, footer, favicon). No dice motifs anywhere else.
- No gradients, glassmorphism, dashboard chrome or attention-seeking animation.

The only real images in the product are the photos users take as proof and optional avatars.

---

## Production setup (Supabase)

### 1. Create a project

Create a project at [supabase.com](https://supabase.com) and note the project URL, anon key and service role key.

### 2. Run the schema

Open the Supabase SQL editor and run, in order:

1. `supabase/migrations/0001_init.sql`
2. `supabase/seed.sql` (36 activities)

Or use the CLI:

```bash
npx supabase link --project-ref <your-ref>
npx supabase db push
# then run supabase/seed.sql in the SQL editor
```

The migration creates:

- `profiles`, `activities`, `completions`
- generated `points` and `search_vector` columns
- profile bootstrap trigger on `auth.users`
- `is_username_available()` RPC
- `complete_activity()` RPC (the only write path for completions)
- points triggers
- Row Level Security and column-level grants
- private `completion-photos` and public `avatars` storage buckets + policies

### 3. Configure auth

In Supabase → Authentication:

- Enable the Email provider.
- Set **Site URL** to your deployed URL.
- Add redirect URLs:
  - `http://localhost:5173/auth/callback`
  - `https://your-domain.com/auth/callback`
- For local testing you can disable “Confirm email”. In production, keep it on.

### 4. Add environment variables

Create `.env` (see `.env.example`):

```
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-key>
VITE_SITE_URL=http://localhost:5173
```

Restart the dev server. The demo banner disappears and the app uses Supabase.

The service role key is only needed for future server-side scripts. Never expose it to the browser.

### 5. Generate types (optional)

```bash
npx supabase gen types typescript --linked > src/types/database.ts
```

The app currently uses hand-written row types in `src/lib/api/supabase.ts`.

---

## Scripts

```bash
npm run dev        # dev server
npm run build      # typecheck + production build
npm run typecheck  # tsc -b
npm run lint       # oxlint
npm test           # vitest
npm run seed:sql   # regenerate supabase/seed.sql from src/data/activities.ts
npm run sitemap    # regenerate public/sitemap.xml
npm run shots      # Playwright screenshots of every screen (dev server running)
npm run test:e2e   # Playwright happy path (dev server running)
npm run test:visibility  # Playwright public/private completion checks (dev server running)
npm run test:share       # unit checks for the share-page OG Edge Function (no server needed)
```

---

## Architecture

```
src/
  data/            activities (36) + category/difficulty metadata
  types.ts         shared domain types
  lib/
    api/           demo.ts (localStorage + IndexedDB) and supabase.ts (same interface)
    camera.ts      getUserMedia state + frame capture
    image.ts       resize/compress, EXIF stripping via canvas re-encode
    queries.ts     TanStack Query hooks
    config.ts      env detection, demo vs Supabase
  contexts/        Auth + toast providers
  components/      layout, activity, camera, profile, auth, UI primitives
  pages/           Home, Explore, ActivityDetail, CompleteActivity, Profile,
                   MyActivities, SharedCompletion, Settings, Login, Signup, legal
  router.tsx       routes + auth guard
supabase/
  migrations/0001_init.sql
  seed.sql
scripts/
  generate-seed.ts, generate-sitemap.ts, smoke.mjs
```

### Data flow for a completion

1. User opens `/activities/:slug/complete` (auth required).
2. Camera frame → canvas → JPEG at max 1600px, q0.82 → EXIF/GPS gone.
3. Demo: photo stored in IndexedDB; Supabase: upload to `completion-photos/<uid>/<uuid>.jpg`.
4. `complete_activity(activity_id, photo_path)`:
   - reads points from the activity (never from the client)
   - rejects duplicates
   - inserts the completion
   - trigger increments `profiles.total_points`
5. Profile, history and completion queries invalidate; success screen shows the points.

Photos are private. Owners get signed URLs. Public completion pages can read the photo only while the completion is public.

---

## Testing

- `npm test` covers the activity catalogue, points mapping, formatting and redirect safety.
- `scripts/smoke.mjs` walks every screen with a fake camera and saves screenshots to a temp folder.
- `scripts/e2e.mjs` drives discovery → demo login → camera → submit → duplicate guard → share → profile privacy → signup.
- `scripts/visibility.mjs` flips a completion public → private → public and checks that a logged-out visitor loses access while it is private.
- `scripts/share-meta.mjs` checks the OG Edge Function for invalid tokens, unconfigured Supabase, public completions (title, points, signed photo), private completions and outages.
- All Playwright scripts expect `http://localhost:5173` to be running.
- Database/RLS testing is documented in the build plan: create two users and verify that user A cannot read user B’s private completion or photo, that anon cannot insert completions, and that points cannot be forged.

---

## Deployment (Vercel)

1. Push the repo to GitHub.
2. Import it in Vercel (Vite preset is detected).
3. Add the environment variables from `.env.example` (service role not needed in the client).
4. Deploy.
5. Add the production URL to Supabase auth Site URL and redirect URLs.

`vercel.json` contains the SPA rewrite so deep links work.

### Share previews

The share page sets `og:title`/`og:description` in the browser for humans and in-app browsers. Social crawlers do not execute JavaScript, so `vercel.json` rewrites `/c/:token` requests from known bot user-agents to the Edge Function at `api/share.js`. That function reads the public completion with the anon key (so RLS still applies), signs the photo URL, and returns real Open Graph/Twitter tags. Private or unknown completions get a `404` + `noindex` page. On other hosts (or local dev) crawlers still see the generic SPA metadata; the link itself works for humans either way.

The function reads `VITE_SITE_URL`, `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (falling back to `SUPABASE_URL` / `SUPABASE_ANON_KEY`). Without Supabase configured it serves a generic, indexable preview page.

---

## Known limitations

- Demo mode stores photos in IndexedDB and accounts in localStorage; clearing site data removes everything.
- No account deletion UI (privacy page explains the email request path).
- No analytics wired by default.
- SPA share links have limited crawler previews (see above).
- Public completion pages expose the photo via signed URLs that expire after an hour; reloading the page re-signs.
- Email confirmation depends on Supabase project settings.

---

## Acceptance checklist

- [x] Browse activities without an account
- [x] Register / sign in / sign out / persistent session
- [x] Open activity details
- [x] Launch device camera and capture a photo
- [x] Save completion against the correct user and activity
- [x] Award points exactly once
- [x] Updated profile and history
- [x] Share a completion
- [x] Mobile and desktop layouts
- [x] Database and photo privacy rules designed and testable
