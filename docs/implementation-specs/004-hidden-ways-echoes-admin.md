# 004: Hidden ways lead on, echoes never repeat, the why-prompt, the admin panel

Status: **done** (2026-11-24)

Asked by Stan on 2026-11-24.

## 1. Hidden ways lead to the next land only
- Each land's hidden way still opens a trial (the Cradle: the Eternal City). Its far end opens a door to the **next land on the path, and only that one** (`World.nextLand()`). The last land has no door.
- No spirit fights any more. Reaching the far end the first time claims `trial-crossed` and `secret-boss` (+750 embers, Skip Flask II, the look, Hearthwood keepsakes, Goosey), so every look, gear unlock and leaderboard feat keeps working.
- No saving inside a trial: every run starts from the beginning. The platformer's lanterns are only lights; a hit puts you on the last safe ground.
- The reward is hinted: the start card says "Something glints at the far end" and a little chest pulses at the end of the progress bar until it has been taken (then a door).
- The Rootway became quick travel: at an opened hidden way, only lands you have walked. Campfire fast travel (visited lands) is unchanged.

## 2. Echoes
- Never your own: the server excludes this account and any account with the same email; the browser remembers ids it uploaded (localStorage, a year).
- Never the same walk twice: the browser remembers replayed ids (60 days) and sends them as `skip`; a shown walk leaves the pool. When the pool is empty the game fetches again (at most 3 times per visit), else the land stays empty. Up to two walks per other player per fetch.
- Hidden cities keep "always at least one ghost" (Stan, 2026-11-22), but unseen runs come first and a finished run hands over to the next unseen one.

## 3. The why-prompt
- Wrong reasons used to come from other questions in the same fight, so the right one was obvious.
- New optional `why: [string, string]` on choice and order questions: two false reasons written for that very question. Used when present; the old pick is the fallback. `npm run check` validates them and prints the coverage. Exported as private data.
- First batch: the Cradle's standard-library camp (`std1`–`std15`). On 2026-11-24 every other choice and order question on all four paths got its own pair too, so coverage is 2413/2413. The old pick from other questions remains only as a fallback for new questions written without `why`.

## 4. Admin panel
- `GET /v1/admin/players` (see `docs/API.md`): email, name on the board, first seen, last seen. Owner only: `OWNER_EMAIL` + Google sign-in, verified token; everyone else gets 404.
- `players.last_seen_at` (migration 0004), refreshed at most every 5 minutes on any signed-in call.
- "⚙ Admin" button in the bottom-left corner, shown only when `/v1/me` says `is_owner`.
- Guests (added the same day): a game played without signing in pings `POST /v1/guests/ping` with a random browser id. The panel lists each as "Guest" with first and last seen time (table `guest_visits`, migration 0005).
