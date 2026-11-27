# Study Quest tracker (/tracker)

A separate study page next to the game: a list of Python topics with links, "mark studied", a quiz per topic and a
retention bar for spaced reviews. It started as a claude.ai artifact and now lives in this repo.
It is **separate from the game**: no embers, no leaderboard, nothing in the game save.

## Where things are

| What | Where |
|---|---|
| Page | `client/tracker/index.html` (look and styles), `client/src/tracker/main.ts` (UI) |
| Rules | `client/src/tracker/logic.ts` (states, `schedule()`, `info()`, `dueAt()`, question picking, import), tests in `logic.test.ts` |
| Storage | `client/src/tracker/store.ts`: Supabase table `tracker_progress` when signed in; localStorage in local dev without Supabase settings |
| Shared content | `client/src/tracker/data/topics.json` and `data/questions/<topic id>.json` (same for everyone, no user data) |
| Database | `server/alembic/versions/0006_tracker_progress.py` (table + RLS policies); RLS test `server/tests/test_tracker_rls.py` |
| Build | `client/vite.tracker.config.ts` builds `dist/tracker/index.html` after the game (`npm run build` runs both) |
| Game button | `client/src/ui/studyLink.ts`: corner button (next to Admin), sign-in screen, game picker, menu |

The page imports no Phaser and no game code. It shares only `platform.ts` (the Supabase client), so a player
signed into the game is signed in here too (same origin, same stored session). Signed-out visitors get the same
Google sign-in, which returns them to `/tracker/`.

## Topic flow

- **Not studied** (no row): MARK STUDIED saves `studied_at`.
- **Studied**: QUIZ and "Studied X days ago". UNDO (deletes the row) until the first quiz attempt.
  A studied topic without questions shows "Quiz coming soon". A failed first quiz keeps it studied.
- **Passed** (80%+ once): QUIZ stays for reviews, plus the retention bar.
- LEARN WITH AI (any state) only copies a lesson prompt (teaching steps; no tracker or database details, no notes).

## Retention

Ported from the old page, unchanged except for the states:
- Retention now = `refill × 0.5^(days since reviewed_at / half_life)`, computed when shown. Nothing lowers it in the database.
- First pass: half-life 14 days, refill 100. Pass on a later day: half-life × 2 (max 180), +1 pass. Pass the same day: no change.
  Failed review: half-life ÷ 2 (min 7), refill = score.
- After every quiz on a passed topic (first pass included) `due_at` = `reviewed_at + half_life × log2(refill / 50)` days
  (the moment retention hits 50%); `reviewed_at` if refill ≤ 50. For future reminders (push notifications are not built).

## Questions

Up to 8 per attempt. Per user: unseen first, then those missed last time, then those seen longest ago; answers shuffled.
Each question has a stable id `<topic>-NN` (never change or reuse it) and `options[0]` is correct. A question with
`run: true` (or a string of extra code) is executed by `npm run check` (`scripts/check-tracker.ts`): the last
printed line, or the exception name, must equal `options[0]`.

## Database and security

`tracker_progress` (one row per user and topic) is the **one table the browser reaches directly** through Supabase.
Its row-level security policies allow a signed-in user (`authenticated`) to select, insert, update and delete only rows
where `user_id = auth.uid()`; `anon` has no rights at all. Every other table keeps RLS on with no policies (server only).
`user_id` references `auth.users` and is deleted with the account.

The table lives in its own schema, `study` (migration 0007). Supabase → Integrations → Data API must be **enabled**
with **only `study`** in its exposed schemas, so the game's tables in `public` are never reachable from the browser.

## One-time import from the old artifact

Open `/tracker/?import` while signed in and paste `{"start": {...}, "backup": {...}}` (old DATA starting values and
the old COPY BACKUP output). done → passed with history; ready → studied; progress → not studied. A topic is written
only if it has no row yet or the import is newer, so running it twice changes nothing. Personal import files are
named `*.local.json` and are git-ignored.
