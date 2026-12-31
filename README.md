# Sanctuary Live — Real-Time Interactive Church Event & Contest App

A mobile-first, real-time interactive event and contest web application designed for church programs (Watchnight, Youth Sunday, Anniversary, Family Night). A single host/MC runs the show from a laptop or projector while the entire congregation participates simultaneously via QR code or a 4-character room code — **with zero app download and zero login required for participants**.

## Features

- **Zero-Friction Participant Mobile View (`/` & `/join/:code`)**
  - Join with Name / Family Name and optional Team/Wing.
  - Persistent `localStorage` session recovery (`session_id`, `event_id`, `name`, `team`) so refreshing or temporary signal drops inside a sanctuary never kick a player out.
  - Large accessible tap buttons (`>= 56px`), high-contrast colors, and A/B/C/D badges.
  - Auto-synced modes: `lobby`, `quiz`, `poll`, `wall`, `blessing`, `results`.
- **Host / Projector View (`/host`, `/host/:eventId`, `/screen/:eventId`)**
  - Host PIN protection backed by `event_secrets` & `SECURITY DEFINER` RPCs.
  - Single MC control bar: switch modes, cue `Next Question`, `Start Timer`, `Reveal Answer`, `Show Leaderboard`, `Lock/Unlock Submissions`, toggle `Big Screen` mode, or open a dedicated `/screen/:eventId` projector tab.
  - **Post-Timeout Right-Answer Winners Wall:** Automatically upon timer expiration (or manual reveal), every participant who answered correctly is displayed by name, team, speed, and points earned on the host & projector screen.
  - **Question & Poll Manager (CRUD):** Create, edit, reorder, and delete quiz questions and live polls.
  - **Moderation Queue & Blessing Match:** Approve/hide incoming Gratitude & Prayer Wall notes and trigger `distribute_blessings(event_uuid)` for random derangement pairing (no one receives their own blessing).
  - **1-Click Demo Seed & CSV Export:** Load 5 Bible trivia questions, 3 "This or That" polls, and sample blessings in seconds, and export final scores to CSV.

---

## 1. Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase Dashboard.
3. Copy the entire contents of `supabase/schema.sql`, paste it into a new SQL query, and click **Run**.
   - This creates all 6 tables (`events`, `event_secrets`, `participants`, `questions`, `responses`, `submissions`), indexes, RLS policies, Realtime publications, speed-weighted `submit_response`, and `distribute_blessings(event_uuid)`.
4. Verify Realtime is enabled:
   - In Supabase Dashboard → **Database → Replication**, ensure `events`, `participants`, `responses`, and `submissions` are published to `supabase_realtime` (handled automatically by `supabase/schema.sql`).

---

## 2. Environment Configuration

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Fill in your Supabase credentials from **Project Settings → API**:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   VITE_DEFAULT_HOST_PIN=2027
   ```

---

## 3. Local Development

```bash
npm install
npm run dev
```

- Participant Join Screen: `http://localhost:5173/`
- Host / MC Console: `http://localhost:5173/host`

### Quick 10-Second Demo Test
1. Open `/host` and click **Launch Event Dashboard** (default Host PIN: `2027`).
2. Click **Load Demo Data** in the top bar.
3. Open **Projector Tab** (`/screen/:eventId`) or toggle **Big Screen**.
4. Scan the QR code (or open `/` in a second browser tab / mobile phone) and enter the 4-character room code.
5. Switch modes (`Quiz`, `Poll`, `Wall`, `Blessing`, `Results`) and click **Start Timer** — watch all screens sync instantly!

---

## 4. Deploy to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the repository in [vercel.com](https://vercel.com).
3. Add Environment Variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_DEFAULT_HOST_PIN` (optional)
4. Add a `vercel.json` SPA rewrite (already included) or ensure client-side routes (`/join/:code`, `/host/:eventId`, `/screen/:eventId`) rewrite to `/index.html`.
5. Click **Deploy**.
