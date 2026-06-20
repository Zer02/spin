# SPIN — Local Tennis Network

Nuxt 3 + Supabase app for geo-tagged tennis leagues with Elo ratings, match challenges, and seasonal invitationals.

## Quick start

### 1. Supabase setup
- Create a project at supabase.com
- Run `supabase-schema.sql` in **SQL Editor**
- Copy keys from **Settings → API**

### 2. Environment
```bash
cp .env.example .env
# Fill in SUPABASE_URL, SUPABASE_KEY, SUPABASE_SERVICE_KEY
```

### 3. Run
```bash
npm install
npm run dev
```
Requires Node >= 20.19.0

---

## Pages

| Route | Description |
|---|---|
| `/` | Landing page |
| `/explore` | Browse venues + public leagues |
| `/leaderboard` | Global SSR leaderboard |
| `/login` | Auth (password + magic link) |
| `/dashboard` | User's leagues |
| `/league/[slug]` | League standings + challenges |
| `/venue/[id]` | Venue detail + leagues |
| `/venue/new` | Add a court/venue |

---

## How Elo works

All rating math runs server-side in `server/api/matches/complete.post.ts` using Supabase's service-role key — players can't manipulate ratings from the client.

- Base MMR: **1500**
- K-factor: dynamic, scales with `uncertainty` (starts 350, floors at 60)
- Tiers: Rookie → Bronze → Silver → Gold → Platinum → Diamond

---

## What's next

- [ ] Player profile pages (`/league/[slug]/player/[id]`)
- [ ] Seasonal invitational events (`/league/[slug]/events`)
- [ ] OpenStreetMap import for pre-populating tennis courts
- [ ] Push notifications for incoming challenges
- [ ] Admin panel for league owners (advance season, manage members)
