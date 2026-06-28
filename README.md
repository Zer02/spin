# SPIN — Local Tennis Network

Nuxt 3 + Supabase app for geo-tagged tennis leagues with Elo ratings, match challenges, and seasonal invitationals.

## Quick start

### 1. Supabase setup
- Create a project at supabase.com
- Run `supabase-schema.sql` in **SQL Editor**
- Copy keys from **Settings → API** (Project URL, Publishable key, Secret key)

### 2. Environment
```bash
cp .env.example .env
# Fill in SUPABASE_URL, SUPABASE_KEY, SUPABASE_SERVICE_KEY
```

### 3. Install & run
```bash
npm install
npx nuxt prepare   # generates .nuxt/ and root tsconfig.json — required before first run
npm run dev
```
Requires Node >= 20.19.0 (Node 22 LTS recommended — avoids the WebSocket polyfill workaround entirely)

---

## Pages

| Route | Description |
|---|---|
| `/` | Landing page |
| `/explore` | Browse venues + public leagues |
| `/leaderboard` | Global SSR leaderboard |
| `/login` | Auth (password + magic link) |
| `/dashboard` | User's leagues (requires auth) |
| `/league/[slug]` | League standings + challenges |
| `/venue/[id]` | Venue detail + leagues |
| `/venue/new` | Add a court/venue (requires auth) |

---

## How Elo works

All rating math runs server-side in `server/api/matches/complete.post.ts` using Supabase's service-role key — players can't manipulate ratings from the client.

- Base MMR: **1500**
- K-factor: dynamic, scales with `uncertainty` (starts 350, floors at 60)
- Tiers: Rookie → Bronze → Silver → Gold → Platinum → Diamond

---

## Auth

Pages requiring login use `definePageMeta({ middleware: 'auth' })`. The middleware itself lives at `middleware/auth.ts` and redirects to `/login` if no session is found.

Supported login methods:
- Email + password (`signUp` / `signInWithPassword`)
- Magic link (`signInWithOtp`) — note: Supabase free tier rate-limits these emails; if you hit the limit, set a password for your test account directly in **Supabase → Authentication → Users**.

---

## Known issues & troubleshooting

**`Cannot find module` / `Cannot find name 'computed'` errors in every `.vue` file (VSCode only)**
The app runs fine in the browser but the editor shows false errors — almost always means the root `tsconfig.json` is missing or stale. Fix:
```bash
npx nuxt prepare
cat tsconfig.json   # should show: { "extends": "./.nuxt/tsconfig.json" }
```
Then `Ctrl+Shift+P` → `Developer: Reload Window`. If it's still missing after `nuxt prepare`, create it manually:
```bash
echo '{ "extends": "./.nuxt/tsconfig.json" }' > tsconfig.json
```

**`Unknown route middleware: 'auth'`**
Means `middleware/auth.ts` is missing. It should already be included in this repo — if you deleted `.nuxt` or `middleware/` by mistake, restore it from version control.

**`Failed to resolve import "#app-manifest"` on `npm run dev`**
Stale Vite/Nuxt cache, usually after manually deleting `.nuxt`. Fix:
```bash
rm -rf .nuxt node_modules/.vite .output
npx nuxt prepare
npm run dev
```

**Node < 22: WebSocket errors from `@supabase/realtime-js`**
Already handled via `plugins/websocket.server.ts` and the `ws` package in `package.json`. If you still see this error, confirm `ws` is installed (`npm install ws`) and Node is at least 20.19.0. Upgrading to Node 22 LTS removes the need for this workaround entirely.

**Never commit `.env`, `.nuxt/`, or `.output/`**
All three are already in `.gitignore`. If you ever see a GitHub push-protection error about a leaked Supabase key, rotate the key immediately in **Supabase → Settings → API**, then make sure the offending folder is removed from git history (not just gitignored going forward) before pushing again.

---

## What's next

- [ ] Player profile pages (`/league/[slug]/player/[id]`)
- [ ] Seasonal invitational events (`/league/[slug]/events`)
- [ ] OpenStreetMap import for pre-populating tennis courts
- [ ] Push notifications for incoming challenges
- [ ] Admin panel for league owners (advance season, manage members)