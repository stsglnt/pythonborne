# Pythonborne — Co-op ("Phantom Summoning") Spec

Status: v1 built (summon signs via the two items, sessions, Lock-in & debate, phantom death, rewards) · see docs/API.md "Co-op" for what is and isn't done
Scope: 2-player co-op (host + 1 phantom) across a whole area, server-authoritative

---

## 1. Goals & non-goals

### Goals
- **True co-op per area**: a phantom joins the host's world for one area (map), walks with the host, and takes part in every encounter until the area boss dies or the session ends.
- **Talking is the gameplay**: co-op mechanics are built so players *must* explain Python concepts to each other (split information, lock-in, debate). We never rely on "players can't communicate" — assume they use Discord.
- **Learning stays intact**: the host's world and progress are the host's; the phantom is rewarded only for their own correct answers.
- **Generous timing**: this is a thinking game, not a reflex game. No co-op mechanic may shorten existing question timers.

### Non-goals (v1)
- More than one phantom.
- Built-in voice chat (WebRTC/TURN). Players use Discord etc.
- A shared live code editor (CRDT/OT).
- PvP inside co-op (invasions). The room infrastructure should make it possible later.

---

## 2. Glossary

| Term | Meaning |
|---|---|
| **Host** | Player whose world is used. Owns progress, quests, embers drop. |
| **Phantom** | Summoned player. Appears as a blue-tinted ghost sprite. |
| **Area** | One map/region with its quests and one boss. Co-op lasts at most one area. |
| **Summon sign** | Marker a player places to be summonable by strangers. |
| **Session** | One co-op instance: host + phantom in one area. |
| **Encounter** | Any fight/quiz event (mob, elite, quest, boss). |
| **Phase** | One question cycle inside an encounter. |

---

## 3. Summoning

### 3.0 The two key items (decided)
Co-op is opt-in through two key items, as in Elden Ring. Both drop from the Cradle's first camp, **Iterath, the Wandering Interpreter** (the wizard by the starting campfire). Saves that cleared that camp earlier receive them on their next visit.

| Item | Use |
|---|---|
| **Pyre of `__init__`** | Plant a blue-and-gold flame at the entrance of a land you have reached. While it burns and you are online and idle, you are summonable there. |
| **Mirror of the REPL** | Raise it at a land's entrance: the flames planted there appear on your map, and you can summon their owner. |

The server only tracks summonable players while a flame is planted, and only lists flames to a player holding the mirror at that entrance. Code: `client/src/content/keyitems.ts`, `World.wizardGifts()`; the items are `unlock({ kind: 'key' })` in `rules.ts`.

### 3.0.1 Decisions on the open questions
- **Q1:** free-text chat with strangers is off by default; quick-chat presets are always on.
- **Q2:** summoning happens only at the area entrance.
- **Q3:** to plant a flame in an area you must have reached it in your own world (its boss doesn't have to be beaten).

### 3.0.2 Choices made while building v1
- Invite links are replaced by the two items. The online list exists: players switch themselves Online (off by default, remembered in the browser) and see everyone else who is online, with their land and status. "Call here" brings an online player into your world if they carry the Pyre and have reached your land; they get the same 30 s accept card.
- Q2 relaxed (Nov 2026): the Pyre and the Mirror are used from the Co-op panel anywhere in a land, not only at the campfire. The flame and the mirror stand on the ground where you used them, and flames gather around your mirror. A summoned or called phantom arrives next to the host, not at the entrance. Summoning still can't happen during a fight.
- Menus: Esc / ☰ Menu opens the game menu anywhere (character, co-op, map, gear path, matrix progress, tome, journal, coliseum, leaderboard, save code, help, start over). The campfire keeps only what needs a fire: resting, the daily ember, level up, fast travel and the Phantom Bell.
- Every quiz fight in the land is shared. Only the daily Omen (a personal ritual) and the Proving Tower (a personal record) stay solo. Trials and the Eternal City's platforms are played by the host; the phantom sees "your host is busy" and is pulled into every fight inside them.
- Split information is generic: one player sees the question (and code), the other the options. Shadow questions are entry-level questions from the same fight or land.
- Code quests are graded by the host's game (it runs the code in the browser), so the server trusts the host's result there. Only the host's world is affected.
- Free text: each player opts in (remembered in the browser); it works only when both have. 300 characters, one message a second, a light word filter, mute, and report (stored as a `coop-report` event with the last 20 chat lines).
- Solo camps have no clock, so a co-op question gets **60 s (90 s with code)**: Lock-in needs a deadline, and this keeps the "never shorter" rule generous. Debate is 30 s. After a result, the next question starts when both press Next (or after 20 s).
- Only camps and the land's bosses are shared. Other fights (map guardians, review phantoms, hidden places) stay solo for the host; the phantom sees "your host is busy".
- Reconnect: the session waits 30 s; the running question does not pause.
- Phantom embers: 10 per own correct answer at camps, 20 at bosses, stored server-side and claimed when the phantom gets home.


Three ways to get a phantom:

1. **Invite link / code**: host generates a link (`/summon/<code>`), the friend opens it. Code is valid 10 minutes, single use.
2. **Online list**: host picks from the opt-in "who's online" presence list → the target gets an invite toast (accept/decline, 30 s timeout).
3. **Random summon signs** (souls style):
   - Any player can place **one** summon sign at the **entrance of an area** they have reached in their own world.
   - The sign is active while that player is online and idle (not in a session, not in an encounter). Going into an encounter or logging out removes it.
   - The host, standing at that area's entrance, sees an "Available phantoms" list (or glowing signs on the map) and picks one.
   - The sign owner gets a confirm toast (auto-accept setting allowed). Then they are moved into the host's world.

**Constraint:** summoning is only allowed **at the area entrance, before any encounter in that area has started** for this attempt. (Keeps sessions clean: one area, from start to boss.) → see Open question Q2.

When a session starts, the phantom's own game state is frozen (saved). When the session ends, they return to exactly where they were.

---

## 4. Session lifecycle

```
IDLE
 └─ summon accepted ─► JOINING (load host area, 20 s timeout)
                         └─► ACTIVE (exploring)
                               ├─ host triggers encounter ─► ENCOUNTER ─► ACTIVE
                               ├─ boss killed ─► VICTORY ─► ENDED (phantom sent home)
                               ├─ phantom dies ─► ENDED (phantom sent home)
                               ├─ host dies (no revive) ─► ENDED
                               ├─ host leaves area / logs out ─► ENDED
                               ├─ either disconnects ─► RECONNECTING (30 s) ─► ACTIVE | ENDED
                               └─ host or phantom "dismiss/leave" ─► ENDED
```

- **ENDED** always: settle phantom rewards (already credited per event, see §9), show a summary screen to both, return phantom to their world.
- The phantom is never in the host's world across two areas. New area = summon again.

---

## 5. Movement & tether

- Both players move freely. The phantom has a **soft tether** to the host:
  - Tether radius: `TETHER_RADIUS` (default ≈ 1.5 screen widths; configurable). It should feel like free walking.
  - Past the radius: the screen edges fog up, and a warning appears "You are drifting from your host's world".
  - After `TETHER_GRACE` (default 5 s) outside the radius, the phantom fades and reappears next to the host.
- **Only the host can trigger** anything: NPC talk, quest start, attacking a mob, opening doors, picking up items, entering the boss fog gate.
  - The phantom walking into a mob does nothing (it walks through it like a ghost).
- When the host starts an encounter, the phantom is **pulled in automatically** (teleported into the encounter), regardless of distance.

### Sync
- Position updates: each client sends its own position at ~10 Hz. The server relays it to the other player; the client interpolates.
- Movement is client-authoritative with a server sanity check (max speed, tether radius). Combat/quiz state is fully server-authoritative (§11).

---

## 6. Encounter mechanics

All damage rules:
- **Boss / enemy attacks hit both players** no matter which mechanic is running.
- Enemies do **not** deal extra damage in co-op. Difficulty comes from **more enemy HP** (§8).

Different enemy types trigger different co-op mechanics. Proposed mapping (configurable per enemy in content data):

| Enemy type | Co-op mechanic |
|---|---|
| Regular mob | **Lock-in** (6.2) |
| Elite mob | **Split information** (6.1) |
| "Hexer" / caster mob | **Elimination charges** (6.3) |
| Quest / NPC quiz | **Lock-in**; code quests → 6.5 |
| Boss | Mixed: phases rotate Split → Lock-in → Elimination; final phase is always Split |

### 6.1 Split information
Each phase, the server sends **different halves** of the question to each player. Roles swap every phase.

Split templates (the question bank must say which templates a question supports):
- **Snippet / options**: A sees the code snippet, B sees the answer options. A must describe the code; B reads options; one of them answers (the player holding the options submits).
- **Traceback / grimoire**: A sees an error/traceback, B sees a "grimoire" page of docs with the relevant rule hidden among others. B must find and explain the rule; A answers.
- **Input / predict**: A sees the input data, B sees the function. One of them predicts the output.

Rules:
- Phase timer = the question's normal timer **+ `SPLIT_BONUS_TIME`** (default +30 s), because explaining takes time.
- Only the designated "answerer" submits. Wrong answer → enemy hits both.

### 6.2 Lock-in & debate
1. Both players see the same full question and answer **independently** within the normal timer. Answers are hidden from each other until both lock in (or time runs out).
2. **Agree & correct** → "Resonance": bonus damage (`RESONANCE_MULT`, default ×1.5).
3. **Agree & wrong** → enemy hits both.
4. **Disagree** → both choices are revealed → **debate window `DEBATE_TIME` (default 30 s, minimum 30 s)**. During debate either player may change their answer. When the window ends (or both press "Ready"), the **host's** answer is final.
5. One player didn't answer in time → the other player's answer counts (no Resonance possible).

### 6.3 Elimination charges
- The host gets the main question (normal timer).
- At the same time, the phantom gets a shorter **shadow question** (same topic, easier tier). Correct → the phantom gets 1 **Elimination charge**.
- The phantom can spend a charge to strike out one wrong option on the host's question (server picks a random wrong option and reveals it to both).
- Charges persist for the rest of the area (max `MAX_CHARGES`, default 3), so they can be saved for the boss.
- The shadow question has its own normal timer. The host's timer is **paused** while the phantom is answering the shadow question, so timing pressure never stacks.

### 6.4 Revive
- Only the **host** can be revived (the phantom goes home on death, see §7).
- Host HP hits 0 → the encounter pauses → the phantom gets a **revive streak**: `REVIVE_STREAK` questions (default 3) in a row, normal timers.
  - All correct → the host returns with `REVIVE_HP` (default 30%). The encounter continues.
  - Any wrong → the host dies (normal solo death: drop embers) → session ENDED.
- Once per encounter.

### 6.5 Code quests (real Python in the browser)
- **Host only** types and runs code.
- The phantom sees a **read-only live mirror** of the host's editor (content + cursor + run output), streamed through the session.
- The phantom helps via chat (§10). No phantom input to the editor.
- Mirror updates are debounced (e.g. 200 ms, send full editor text or diffs). It's fine if it's a bit behind.

---

## 7. Death rules

| Event | Result |
|---|---|
| Phantom HP → 0 | Phantom **sent home**, keeps already-earned embers/points. Host continues solo; current encounter enemy HP is rescaled to solo value for the remaining part. |
| Host HP → 0 | Revive streak (6.4). If it fails → host dies as in solo (drop embers), phantom sent home. |
| Both at 0 in the same hit | Host revive is not possible (phantom is dead) → host dies, phantom sent home. |

---

## 8. Balancing

All values configurable in one `coop.config` (server-side).

| Parameter | Default | Note |
|---|---|---|
| `ENEMY_HP_MULT` | ×1.6 | All enemies incl. boss in co-op |
| `BOSS_HP_MULT` | ×1.8 | Overrides the above for bosses |
| `PHANTOM_HP_MULT` | ×0.7 | Phantom has less HP (white phantom feel) |
| `HOST_HP_MULT` | ×1.0 | Unchanged |
| `ENEMY_DMG_MULT` | ×1.0 | **Unchanged** |
| `SPLIT_BONUS_TIME` | +30 s | |
| `DEBATE_TIME` | 30 s | Never below 30 s |
| `RESONANCE_MULT` | ×1.5 | |
| `MAX_CHARGES` | 3 | |
| `REVIVE_STREAK` | 3 | |
| `REVIVE_HP` | 30 % | |

### Timing rule (important)
Co-op never shortens any question timer. Any new timed mechanic must add time, not take it away. Treat any change to timers as a design decision, not a tuning tweak.

---

## 9. Progress & rewards

### Host
- Gets **full progress** for everything in the area, as in solo, including mastery for questions the phantom answered or that were discussed.
- Embers / loot / quest completion / boss kill all go to the host's world.

### Phantom
- Earns **embers + points** only for **their own correct answers** (answers they submitted: split answerer, lock-in, shadow questions, revive streak).
- Credited to the phantom's save **immediately per event** (not at the end), so disconnects and deaths never lose earned rewards.
- Does **not** get quest completion, area progress, boss kill credit, or loot in their own world.
- Phantom rewards come from the server only.

### Leaderboard
- **No changes.** One leaderboard, co-op isn't split out.

### Badge
- **"Pair Programming"** badge: awarded to both players the first time they finish an area boss together. Shown on profile / leaderboard row.
  - Optional later: tiers (e.g. 5 / 25 co-op boss kills).

---

## 10. Communication

- **Quick-chat presets** (souls gestures style), always available: "I think A/B/C/D", "Not sure", "Trust me", "It's a trap", "Explain?", "Ready", "Wait", "Thanks!", plus a few emotes. Shown as speech bubbles above the sprite and in the chat log.
- **Free text chat**: needed so the phantom can suggest code in code quests.
  - Invite / online-list sessions: free text on by default.
  - Random summon-sign sessions: see Open question Q1.
  - Basic protections: profanity filter, mute, report button, max message length (e.g. 300 chars), rate limit.
- No built-in voice.

---

## 11. Server authority & anti-cheat

- The server holds the full encounter state: HP, phase, timers, the question bank **including correct answers**.
- **Correct answers never reach a client** before resolution. Clients get only what their role should see (split halves differ per player).
- Clients send **intents** only: `answer`, `change_answer`, `ready`, `use_charge`, `quick_chat`, `chat`, `position`.
- Timers are server-side; late answers are rejected by server time.
- Phantom rewards and badges are granted only by the server.
- Rate-limit all intents; validate positions (speed, tether).

---

## 12. Technical architecture

### 12.1 Backend (FastAPI)
- **WebSocket endpoint** `/ws/session/{session_id}`, authenticated with the login token.
- **SessionManager** (in-memory dict `session_id → Session` on a single instance for v1). Later: Redis pub/sub + sticky sessions if scaling is needed.
- **Session** object: players, area id, state machine (§4), current encounter, timers (`asyncio` tasks), reconnect timers.
- **EncounterEngine**: shared, mode-agnostic engine (phases, timers, resolve, damage). Co-op mechanics plug in as strategies (`SplitStrategy`, `LockInStrategy`, `EliminationStrategy`, `ReviveStrategy`). **Build it so PvP can reuse the same engine and room infra.**
- **Matchmaking for summon signs**: REST endpoints + simple DB/in-memory index by `area_id`.

### 12.2 REST endpoints (sketch)
```
POST   /coop/invite                 → {code, url}
POST   /coop/invite/{code}/accept   → {session_id}
POST   /coop/invite/player/{id}     → sends invite toast via presence channel
POST   /coop/signs                  → place my sign {area_id}
DELETE /coop/signs                  → remove my sign
GET    /coop/signs?area_id=…        → list available phantoms
POST   /coop/signs/{sign_id}/summon → {session_id} (after sign owner confirms)
POST   /coop/session/{id}/leave
```

### 12.3 WebSocket message protocol (sketch)
Server → client:
```
session_state      {state, players, area_id, hp, tether}
peer_position      {x, y, facing, anim}
encounter_start    {encounter_id, enemy, mechanic}
phase_start        {phase_id, role, view, deadline}   # view differs per player
peer_locked        {}                                  # lock-in: peer has answered (not what)
debate_start       {host_choice, phantom_choice, deadline}
phase_result       {correct, correct_option, dmg_to_enemy, dmg_to_host, dmg_to_phantom}
charge_update      {charges}
option_eliminated  {option}
revive_start       {deadline}
editor_mirror      {text | diff, cursor, output}
chat               {from, text | preset}
reward             {embers, points}                    # phantom only
session_ended      {reason, summary}
```
Client → server:
```
position {x, y, facing, anim}
answer {phase_id, option}
change_answer {phase_id, option}
ready {phase_id}
use_charge {phase_id}
chat {text} | quick_chat {preset_id}
editor_update {text | diff, cursor, output}   # host only
leave {}
```

### 12.4 Data model (new tables, sketch)
```
coop_sessions   (id, host_id, phantom_id, area_id, source[invite|online|sign],
                 started_at, ended_at, end_reason, boss_killed bool)
summon_signs    (id, player_id, area_id, created_at, active bool)   -- or in-memory
coop_rewards    (id, session_id, player_id, embers, points, event, created_at)
badges          (player_id, badge_id, awarded_at)
reports         (id, reporter_id, reported_id, session_id, reason, created_at)
```

### 12.5 Client (Vite + Phaser + TS)
- `CoopClient` service: WebSocket connection, reconnect with backoff, typed messages.
- Phantom sprite: host's player sprite with blue tint + transparency + name label.
- Remote position interpolation (buffer ~100 ms).
- Tether fog overlay + warning.
- Encounter UI variants: split view (half-card + role banner "You hold the CODE / You hold the OPTIONS"), lock-in (peer locked indicator, debate timer), elimination (charges counter, struck-out option), revive overlay.
- Code quest: read-only editor mirror for the phantom.
- Chat panel + quick-chat wheel (hotkey).
- Summon UI: invite link dialog, online list, summon signs at area entrance, "phantom summoned" / "phantom returned home" banners, end summary screen.

---

## 13. Edge cases

- **Disconnect (either)**: session → RECONNECTING, the current phase timer pauses, 30 s to reconnect. Fail → phantom disconnect = phantom sent home (host continues solo, enemy HP rescaled); host disconnect = session ENDED.
- **Host enters the boss fog gate while the phantom is far away**: the phantom is pulled in (same as any encounter).
- **Host leaves the area / logs out**: session ENDED, phantom sent home.
- **Phantom leaves voluntarily**: same as phantom death but without death animation.
- **Sign owner never confirms**: summon times out after 30 s, sign stays active.
- **Two hosts pick the same sign at once**: first wins (server lock); the other gets "phantom no longer available".
- **Mid-encounter phantom loss**: remaining enemy HP rescaled proportionally to the solo value.
- **Encounter content without split templates**: fall back to Lock-in.

---

## 14. Implementation phases

1. **Infra**: WebSocket session rooms, SessionManager, invite link flow, phantom joins/leaves, position sync + tether, session end + return home. (No co-op mechanics yet; encounters run as solo for the host while the phantom watches.)
2. **Encounter engine + Lock-in**: server-authoritative phases, both players answer, debate window, damage to both, HP multipliers, phantom rewards per event.
3. **Death & revive**: phantom goes home, host revive streak, enemy HP rescaling.
4. **Split information**: question-bank template support, per-player views, role swapping.
5. **Elimination charges** + enemy-type → mechanic mapping + boss phase rotation.
6. **Code quest mirror** + chat (free text + presets) + mute/report.
7. **Online list invites + random summon signs** (matchmaking).
8. **Pair Programming badge** + end summary screen + polish.

---

## 15. Open questions

- **Q1. Free text chat with strangers (summon signs)**: on by default, opt-in, or presets only? (Presets only means the phantom can't suggest code to strangers.)
- **Q2. Summon only at the area entrance?** Or anywhere in an area as long as no encounter is running?
- **Q3. Summon sign requirements**: must the phantom have *reached* the area, or *cleared its boss* in their own world? Any mastery-gap limit?
- **Q4. Phantom reward source**: should phantom embers/points be lower in areas they've already cleared in their own world (anti-farming)?
- **Q5. Content work**: who authors split templates for existing questions — AI-generated in bulk and reviewed, or added gradually?
