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
- **Answers and solutions** live only on the server (`content/private/answers.json`). The client loads questions from `content/public/`.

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
| `POST /me/unlocks` | `game.unlock` | `{ kind, id, source }` | `{ ok, state }` |
| `GET /leaderboard` | leaderboard | – | `{ entries: Entry[] }` |
| `PUT /me/leaderboard` | opt in/out | `{ on, handle }` | `{ entry? }` |

## How the server trusts claims

The `ctx` fields of a `Claim` (`first`, `coins`, `slain`, `level`, `runs`, `from`/`to`) are what the browser computes today. The server must not trust them:

- **`boss-defeated`, `secret-boss`, `legacy-boss`:** only after a won fight in `fights` for that boss.
- **`camp-cleared`:** only after a won fight for that camp.
- **`forge-cleared`:** the server runs the hidden tests in a sandbox. Until that exists, it records the claim but marks the player as unverified.
- **`shrine-medals`, `shrine-practice`, `trial-pickups`, `tower-consolation`:** reflex mini-games can't be verified. Cap them per day and keep their payouts small.
- **`chest`, `mimic`, `map-loot`, `bush`, `wildlife`:** the server knows the map seed, so it can check that the ref exists and hasn't been claimed. Random rolls happen on the server.
- **`duel-won`:** the server picks the rival and checks the race result from the answers it graded itself.
