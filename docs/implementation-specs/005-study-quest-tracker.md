# 005: Study Quest tracker at /tracker

Status: **building** (page, storage and game button built 2026-11-27; reminders and question batches in progress)

## Goal

Move the claude.ai "Study Quest Tracker" artifact into the repo as a second page at `/tracker`, with per-user
progress in Supabase instead of the artifact's `window.claude` database. How it works today: `docs/tracker.md`.

## Decisions

- Second Vite build (`vite.tracker.config.ts`), plain TypeScript, no Phaser or game code. Same look, tabs, list, links,
  subtopics and Next quest block as the artifact.
- Browser talks to Supabase directly (Stan: "do what is easier and will work"). One table, `tracker_progress`, with
  RLS policies for the owner only. No FastAPI endpoints. Migration through Alembic (0006), Postgres only.
- Topic flow: not studied → studied (undo until first attempt) → passed. No "in progress" / "ready" states.
- `info()` and `schedule()` behave as before; `due_at` added. LEARN WITH AI replaces STUDY and only copies a prompt.
- Questions: stable ids, 20-30 per topic is the aim, 8 per attempt, unseen → missed → oldest seen.
- Study Quest button for every player: bottom-left corner (Admin sits next to it), the sign-in screen, the game
  picker and the menu. The game is saved (local and cloud) before leaving.
- Service worker keeps the game and the tracker in separate cache entries.
- No import of the old artifact progress (Stan starts fresh, 2026-11-27); COPY BACKUP removed.

- Reminders: web push, at most one a day from 9:00 local time when a topic is due; hourly GitHub Actions job calls
  `POST /v1/internal/reminders` (needs the VAPID secret, so it can't run in the browser).

## Still to do

- Question batches for the remaining topics (report per batch).

