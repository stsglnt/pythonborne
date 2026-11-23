# Fix: only real players' echoes, never "your own" ghost

Status: **done** (2026-11-23).

## The problem
Stan sees a ghost walking past that looks like himself. Nobody else plays yet, so he should see
**no ghost at all**.

## Why it happens
The server is already correct: `GET /v1/echoes` returns only other players' recordings
(`Echo.player_id != player.id` in `server/app/routers/echoes.py`).

The client invents ghosts when the server has none:
- `client/src/world/echoes.ts`, `EchoLayer.spawn()`: when `this.pool` is empty
  ("nobody else has walked this land yet") it builds a fake walk with `synthWalk(...)` and dresses
  it in `strangerLook(currentLook(w.s))`, which is **your own look with a few pieces swapped**.
  So with zero other players, a ghost that resembles you appears every couple of minutes.
- The same happens in local mode (not signed in): there is no server to ask, so the pool is always
  empty and every ghost is invented.

This "old echo" fallback was left as an open item when echoes shipped (2026-11-22). Stan has now
decided: **remove it.**

## The fix
1. **`world/echoes.ts`, `spawn()`:** delete the `!rec && !this.pool.length` fallback block
   (the `synthWalk` call and the invented record). If no real recording passes nearby, spawn
   nothing and look again later (keep the existing "look again in 20 s" line only when the pool is
   non-empty; when the pool is empty, stop scheduling until a fetch brings recordings).
2. **No echoes without a server:** if `platform().echoes` doesn't exist (local mode), the layer
   never spawns ghosts. Recording and uploading your own walks stays as it is (signed in only), so
   other players can still meet *your* echo.
3. **Belt and braces against seeing yourself:** keep the server filter, and on the client also drop
   any record whose id is one you uploaded this session (keep a small set of uploaded ids, or skip
   records whose `look` equals yours exactly *and* whose points match a walk you recorded). The
   current "same look → stranger outfit" swap stays for real other players who happen to dress like
   you.
4. **Platformer cities** (`city/platformer.ts`): already only replay other players' runs (no
   invented runs); check that this stays true and add a test.
5. **Cleanup:** `synthWalk` in `game/echo.ts` and `strangerLook` stay only if still used (the
   stranger swap uses `strangerLook`); remove `synthWalk` and its tests if nothing else calls it.

## Docs
- `README.md` (Echoes section, line ~108): remove "or an invented …" and say plainly that echoes
  appear only when other players have walked the land; with nobody else, the land is empty.
- Memory note `wandering-ghosts-plan`: the fallback open item is decided (removed).

## Tests
- `game/echo.test.ts` / a new `world/echoes` unit test (logic only): with an empty pool, `spawn()`
  creates no ghost; with records from other players, it does; a record you uploaded is never shown.
- Server: existing test that `/v1/echoes` excludes the caller's own recordings stays green (add one
  if it doesn't exist).

## Done when
- Signed in with no other players: walk a land for 10+ minutes, no ghost appears.
- Local mode (not signed in): no ghost ever appears.
- With a second account that has walked the land: its echo appears as before.
- All AGENTS.md checks pass; Pythonborne and Hearthwood both behave the same way.
