# API contract (draft for phase 2–3)

This is the HTTP contract the FastAPI server will implement. It mirrors `GameService` (`client/src/game/service.ts`) one to one, so swapping `LocalGameService` for a `RemoteGameService` needs no changes in scenes or UI.

## Conventions

- **Base URL:** `https://<api-host>/v1`
- **Auth:** every endpoint except `/health` and `GET /leaderboard` needs `Authorization: Bearer <Supabase access token>`. The server verifies the token against the Supabase project's JWKS and maps `sub` to a row in `players`.
- **State:** every mutating endpoint returns `{ ..., "state": PlayerState }`, the full server-owned state after the change (see `docs/STATE.md`). The client replaces its copy with it.
- **Errors:**
  - `400`: invalid request
  - `401`: no or expired token
  - `403`: the claim isn't allowed, e.g. the boss was never fought
  - `409`: already claimed (for one-off rewards; the response still carries the current state)
  - `429`: rate limited
- **Answers and solutions** live only on the server (`server/content/private/answers.json`). The client loads questions from `server/content/public/`.

## Endpoints

| Method and path | Mirrors | Body | Returns |
|---|---|---|---|
| `GET /health` | – | – | `{ "ok": true }` |
| `GET /me` | load | – | `{ player: { id, handle, is_admin }, state }` |
| `PUT /me/save` | save (client-owned part) | `{ pos, region, visited, broken, cutBushes, maps, seenSteles, tome, look, hiddenGear, wornCharms, wornAmulets }` | `{ state }` |
| `POST /claims` | `game.claim` | a `Claim` (see `rules.ts`), e.g. `{ "reason": "camp-cleared", "ref": "pc-basics" }` | `{ reward: Reward, state }` |
| `POST /fights` | starting a fight | `{ kind: "camp" \| "boss" \| …, ref }` | `{ fight_id, questions: PublicQuestion[], enemy_hp }` |
| `POST /fights/{id}/answers` | `game.answer` | `{ question_id, choice }` (or `{ code }` / `{ order }`) | `{ correct, explain, embers, enemy_hp, hp, done, outcome? , state }` |
| `POST /me/death` | `game.die` | `{ at: {x, y}, region }` | `{ dropped, lost_forever, state }` |
| `POST /me/drop/recover` | `game.recoverDrop` | – | `{ embers, state }` |
| `POST /me/rest` | `game.rest` | `{ region }` | `{ compass, state }` |
| `POST /me/level-up` | `game.levelUp` | `{ stat: "vigor" \| "strength" }` | `{ ok, state }` |
| `POST /me/items/use` | `game.useItem` / `useSkip` / `drinkFlask` | `{ kind: "fifty" \| "ward" \| "scroll" \| "skip1" \| "skip2" \| "skip3" \| "flask", fight_id? }` | `{ ok, state }` |
| `POST /me/unlocks` | `game.unlock` | `{ kind, id, source }` (kind: charm, amulet, gear, key, decor) | `{ ok, state }` |
| `GET /leaderboard` | leaderboard | – | `{ entries: Entry[] }` |
| `PUT /me/leaderboard` | opt in/out | `{ on, handle }` | `{ entry? }` |

## Echoes (other players' footsteps)

Short recorded walks, replayed as faint ghosts in other players' worlds. They never touch progress. Both need sign-in.

| Method and path | Body / query | Returns |
|---|---|---|
| `POST /v1/me/echoes` | `{ area, kind: "walk" \| "run", every, points: [[x, y], …], look }` | `201 { ok, id }` (the client keeps the id and never replays that recording to you) |
| `GET /v1/echoes` | `?area=<region id or city:eternal / city:oldward>&kind=walk\|run&n=6&skip=<ids already shown, comma-separated>` | `[{ id, kind, every, points, look }]` |

- `points` are pixel positions, one every `every` ms (map walks: 200 ms, at most 40 s; platformer runs: 125 ms, whole run). 10 to 8000 points, at most 80 KB.
- `look` is the walker's outfit (`currentLook` plus visible gear ids). Never a name or id.
- The server keeps each player's newest 4 walks and 2 runs per area and drops anything older than 30 days.
- `GET` returns random recordings by other players, at most two per player, never your own (not this account, and not another account with the same email). `skip` lists recordings this browser already replayed or uploaded (it remembers them for 60 days), so the same walk is never shown twice.

## Admin (owner only)

| Method and path | Returns |
|---|---|
| `GET /v1/admin/players` | `[{ guest, email, handle, first_seen, last_seen, save_updated }]`, signed-in players and guests together, most recently seen first |
| `GET /v1/admin/lb` | `[{ email, lang, level, words_learned, tests_passed, tests_failed, deaths, bosses_beaten, seconds_played, region, first_seen, last_seen, last_sign_in, save_updated }]`, everyone who has played Languageborne, one row per language, most recently seen first |
| `POST /v1/guests/ping` | no sign-in; body `{ id }` (a random UUID the guest's browser keeps). `204`. Only the deployed game sends it, when played without signing in: at start and every 5 minutes while the tab is visible |

- Only the owner gets an answer: the token's email must equal `OWNER_EMAIL` (default `stsglnt@gmail.com`) and the token must say the user signed in with Google (`app_metadata.providers`). Everyone else, `ADMIN_EMAILS` included, gets a 404.
- `GET /v1/me` also returns `is_owner` so the game knows whether to show the Admin button. The server checks again on every admin call.
- Guests (`guest: true`, empty email and handle) come from `guest_visits` (migration 0005): one row per browser, only the id and times, never a name or IP. Rows unseen for 90 days are pruned, and the table is capped at 20,000 rows.
- `last_seen` is `players.last_seen_at`: refreshed on any signed-in call, at most every 5 minutes. For players from before it existed it falls back to their last save, then to their first sign-in.

## Languageborne (a separate game on its own site)

Languageborne (repo `stsglnt/languageborne`) shares this API, the `players` table and Google sign-in. It has its own tables (migration 0009): `lb_saves`, `lb_stats`, `lb_words`, `lb_bosses`. Nothing here reads or writes Pythonborne's `saves`.

| Method and path | Body | Returns |
|---|---|---|
| `GET /v1/lb/me/save` | | `{ state, updated_at }` or 404 |
| `PUT /v1/lb/me/save` | `{ state, updated_at }` | same rules as `/v1/me/save`: last writer wins by `updated_at`, max 512 kB |
| `POST /v1/lb/me/events` | `{ lang: "pl", level: "A1", events: [...] }`, at most 50 events | the updated stats for that language |
| `GET /v1/lb/me/stats` | | `[{ lang, level, words_learned, tests_passed, tests_failed, deaths, bosses_beaten, seconds_played, region }]` |

Events (`kind` plus fields): `test {id, ok}`, `word {id}`, `death {id?}` (id = where), `boss {id}`, `region {id}`, `play {seconds}`. Ids match `^[a-z0-9][a-z0-9._:-]{0,63}$`.

- The server keeps the counters. Clients never send totals. A word or boss counts once per player and language.
- Play time credited per post is capped at the real time since the previous post plus 30 s (120 s for the first post).
- Tests, deaths and first boss wins are also appended to `events` with kind `lb.test`, `lb.death` or `lb.boss`.

## How the server trusts claims

The `ctx` fields of a `Claim` (`first`, `coins`, `slain`, `level`, `runs`, `from`/`to`) are what the browser computes today. The server must not trust them:

- **`boss-defeated`, `secret-boss`, `legacy-boss`:** only after a won fight in `fights` for that boss.
- **`camp-cleared`:** only after a won fight for that camp. In Hearthwood the reward also carries `decor` (the camp's burrow piece); bosses, glade spirits and shrine medals do the same.
- **`help-stars`:** `{ reason, ref, slips }` after a won Hearthwood help. The server will count the slips itself from the fight it ran. Returns `{ stars, decor? }` (the golden gift for ★★★, once).
- **`forge-cleared`:** the server runs the hidden tests in a sandbox. Until that exists, it records the claim but marks the player as unverified.
- **`shrine-medals`, `shrine-practice`, `trial-pickups`, `tower-consolation`:** reflex mini-games can't be verified. Cap them per day and keep their payouts small.
- **`chest`, `mimic`, `map-loot`, `bush`, `wildlife`:** the server knows the map seed, so it can check that the ref exists and hasn't been claimed. Random rolls happen on the server.
- **`duel-won`:** the server picks the rival and checks the race result from the answers it graded itself.

## Co-op (phantom summoning)

Design: `docs/implementation-specs/001-coop-phantom-summoning.md`. Code: `server/app/coop/` (hub, Lock-in engine, balance values in `config.py`),
`server/app/routers/coop.py`, `client/src/coop/` and `client/src/ui/coopBattle.ts`.

What is built: an Online/Offline switch with a live list of who is online (where they are, what they are doing) and
"Call here" to bring one of them into your world; the Pyre of `__init__` / Mirror of the REPL, used from the Co-op panel
anywhere in a land (the flame and the mirror stand on the ground where you used them; flames gather around your mirror);
summoning, the phantom walking in the host's world (positions at 10 Hz, soft tether),
every quiz fight of the land shared (camps, bosses, map guardians, review phantoms, mimics, hidden spirits,
wardens; only the daily Omen and the Proving Tower stay solo), all five mechanics (Lock-in & debate, split
information, elimination charges, code quests with a live read-only editor, host revive), phantom death, phantom
embers credited by the server, quick-chat presets, opt-in free text with mute and report, and an end-of-session summary.

Which mechanic: camps use Lock-in, with every 4th question a code quest when the camp has one. Bosses (and hidden
spirits, Elderhorn) rotate split → lock-in → elimination, and phase II is always split. Map guardians use split;
review phantoms and mimics use elimination; wardens use Lock-in. Balance values: `server/app/coop/config.py`.

### `POST /v1/me/coop/claim`
Embers the player earned as a phantom that their save hasn't received yet. Each reward row is handed out once.
→ `{embers, answers}`. The game calls it when the phantom returns home.

### `WebSocket /ws`
First message `{"t":"auth","token":"<Supabase access token>"}` (closed with 4401 if it's wrong).
Every message is JSON with a `t` field. Rate limit 30/s, 8 KB per message.

Client → server

| t | fields | |
|---|---|---|
| `presence` | `on, handle, level, look, area, max_hp, pyre` | go online (sent again when you change land) or offline (`on: false`) |
| `call` | `target, world` | call an online player straight into your world (they need the Pyre and to have reached your land) |
| `plant` | `area, handle, look, level, max_hp` | plant your flame in that land (you must have reached it) |
| `extinguish` | | put it out (the game does this on any solo fight or when you leave the land) |
| `mirror` / `unmirror` | `area` | raise/lower the mirror; while raised you get `flames` updates |
| `summon` | `target, handle, look, level, world` | summon a flame's owner; `world` is the host's map state the phantom needs |
| `summon_reply` | `from, accept` | the flame owner's answer |
| `pos` | `x, y, f, m` | your position (pixels), facing, moving |
| `quick` | `preset` | quick-chat preset index |
| `busy` | `on, what` | host only: a solo fight the phantom just waits through |
| `enc_start` | `kind (quest/boss/custom), ref, hp, max, dmg, hit, art, scene, subtitle` (+ custom: `tag, name, qids, hard, enemy_hp, hearts`) | host only: start a shared fight. Camps and bosses: the server picks the questions. Other fights: the host names question ids, the server keeps the answers |
| `answer` | `n, option` | lock in, change during debate, answer a split/shadow/revive question |
| `use_charge` | `n` | phantom only: spend an elimination charge |
| `editor` | `n, text, output` | host only: the code-quest editor, relayed to the phantom |
| `code_result` | `n, ok, output` | host only: the code quest was graded by the host's game |
| `chat_pref` | `on` | allow free text (both players must) |
| `chat` | `text` | free text, 300 characters, one per second, worst words masked |
| `report` | `reason` | report the other player; the last chat lines are stored with it |
| `ready` | `n` | end the debate early / go to the next question |
| `flee` | `n` | host only: retreat (bosses: counts as death) |
| `leave` | | dismiss the phantom / go home |

Server → client: `hello{presets}`, `online{list,me}` (only while you are online; each entry: `id, handle, level, area, pyre, status, flame?`), `planted`, `extinguished`, `flames{area,list}`, `summon_req`, `summon_fail{reason}`,
`summon_cancel`, `session{id,role,area,peer,world,phantom_hp,phantom_max}`, `peer_pos`, `quick{role,preset}`,
`host_busy`, `peer_lost{seconds}`, `peer_back`, `peer_gone`, `enc{enemy_hp,enemy_max,hp,...}`,
`phase{n,mech,q|write,view?,answerer,seconds,phase2,revive?,charges}` (no answer in `q`; split sends each player only
their half), `shadow` / `shadow_wait` / `shadow_result` / `shadow_done`, `struck{option,charges}`, `editor`,
`peer_locked{n}`, `debate{n,picks,seconds?,changed?}`, `peer_ready`, `revive{need}`, `revived`, `revive_failed`,
`result{mech,correct,answer,explain,options,picks,final,resonance,dealt,own,enemy_hp,hp,output?}`, `reward{embers,total}`
(phantom only), `enc_end{outcome,hp,correct,total}`, `chat{role,text}`, `chat_state{on}`, `reported`,
`ended{reason,embers,summary}`, `error{code,text}`.

Local testing: start the server with `DEV_AUTH=1` and open the game with `?coopdev=dev:<id>:<email>`. Never set
`DEV_AUTH` on Render.

## Study Quest tracker (not part of this API, except the reminder job)

The `/tracker` page does not call the FastAPI server. It reads and writes the `tracker_progress` table directly through
Supabase with the player's own sign-in, protected by row-level security (migration 0006). See `docs/tracker.md`.

`POST /v1/internal/reminders` (no user token; header `X-Cron-Secret` must equal `CRON_SECRET`, else 403): called hourly by
GitHub Actions. Sends the day's review reminders and returns `{ok, checked, sent, dropped, failed}`, or
`{ok: false, reason}` when `VAPID_PRIVATE_KEY` is missing.
