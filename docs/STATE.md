# Who owns which state

Every field of `SaveState` (`client/src/game/state.ts`) is either **server-owned** or **client-owned**.

- **Server-owned:** progress and the economy. Once the backend is live, only the server may change these fields, and the client gets their values back from the API.
  - Today every write to them goes through `game` (`client/src/game/service.ts`), which runs the rules in `client/src/game/rules.ts`.
  - Never change one of these fields directly in a scene or UI file. Add a rule instead.
- **Client-owned:** presentation, comfort and local exploration. The browser keeps these; they may be synced for convenience, but nothing is trusted from them.

| Field | Owner | Changed by |
|---|---|---|
| `level`, `vigor`, `strength` | server | `levelUp` |
| `embers` | server | `claim`, `answer`, `die`, `recoverDrop`, `levelUp` |
| `weapon` | server | `claim('forge-cleared')` |
| `hp` | server (between fights) | `rest`, `die`, `levelUp`, `drinkFlask`; during a fight the battle screen changes it locally (see note 1) |
| `flasks`, `maxFlasks` | server | `rest`, `die`, `drinkFlask`, `claim('boss-defeated' / 'ember-tended' / 'legacy-boss')`, `unlock` (satchel, pack mule) |
| `items` (50/50, ward, scroll) | server | `claim`, `useItem` |
| `skip` (Skip Flasks I–III) | server | `claim`, `useSkip`, `rest` (compass) |
| `quests` (cleared, best, attempts) | server | `claim('camp-cleared')`; `best`/`attempts` are still written by World (note 2) |
| `bosses` (defeated, attempts, at) | server | `claim('boss-defeated' / 'legacy-boss' / 'secret-boss')`; `attempts` still written by World (note 2) |
| `forges` | server | `claim('forge-cleared')` |
| `drop` (lost embers) | server | `die`, `recoverDrop` |
| `stats` (answered, correct, deaths) | server | `answer`, `die` |
| `chests` | server | `claim('chest' / 'mimic')` |
| `npcs` | server | `claim('npc-loot')`; met/done still written by World (note 2) |
| `charms`, `amulets`, `gear` | server | `unlock` (Blueprint Path pets are gear ids `pet-memo`, `pet-quill`, `pet-brick`; its car is `steed`) |
| `minis` (shrine medals) | server | best/medal written by World after `claim('shrine-medals')` (note 2) |
| `duels` | server | `claim('duel-won')`; losses still written by World (note 2) |
| `decor` (Hearthwood burrow pieces owned) | server | `claim('camp-cleared' / 'boss-defeated' / 'secret-boss' / 'shrine-medals')` give the piece; `claim('help-stars')` gives the golden copy; `unlock` kind `decor`. Starting items are implicit (`game/decor.ts`) |
| `helpStars` (Hearthwood: best stars per camp, grump, spirit) | server | `claim('help-stars')` with the slips of a won help |
| `wellRested` (Hearthwood: right answers left with +10% embers) | server | `rest` (10+ burrow spots filled), `recordAnswer` counts it down |
| `secrets`, `legacy`, `finale`, `towerDrops`, `arena` | server | `claim`; `towerDrops`/`arena`/`finale` still written by World (note 2) |
| `ember` (daily omen) | server | `tendEmber` in state.ts (note 2) |
| `slotPicks` | server | `pickSlot` in state.ts (note 2) |
| `leaderboard` (opt-in, handle) | server | Settings; moves to the `players` table in phase 2 |
| `startedAt` | server | set once when the save starts |
| `phantoms` (questions you got wrong, to review) | server | battle / phantoms.ts (note 2) |
| `recent` (question id -> when it was last asked) | client | `markAsked` in state.ts, called by the battle and duel screens; `freshFirst` / `preferFresh` keep those questions out of other fights for 36 h. Old entries are pruned. In phase 3 the server deals the questions and owns this |
| `wornCharms`, `wornAmulets`, `charm`, `amulet` | client choice, server-validated | the server must check that worn items are owned and fit the slots |
| `pos`, `region`, `visited` | client | movement; the server only checks that `region` is unlocked |
| `broken`, `cutBushes` | client | breaking tiles and cutting bushes (what drops from them is a `claim`) |
| `maps`, `seenSteles` | client | map fog |
| `tome` | client | collected tips |
| `burrow` (Hearthwood: spot id -> item id) | client | the burrow screen (`placeDecor` only accepts owned items in a matching spot) |
| `critter` | client | Hearthwood only: which animal you walk as (`art/critters.ts`); lives in the forest save, so it never travels to Pythonborne |
| `look`, `hiddenGear` | client | cosmetics (the server checks unlocks); `look.weapon` is the weapon art for the swing (`game/weapons.ts`, derived unlocks, nothing else stored); `look.shield` is optional, missing means none (or the kite shield for old saves with the Try/Except Shield) |
| `seenIntro`, `updatedAt`, `version` | client | bookkeeping |

## Notes

- The Study Quest tracker (`/tracker`) keeps nothing in `SaveState`. Its progress is the Supabase table `tracker_progress`, owned by the player and written by the browser under RLS (`docs/tracker.md`).

1. **Fights.** HP during a fight, damage and enemy HP live in the battle screen. In phase 3 the server deals out the questions, checks each answer and decides the fight's outcome, so a client can't simply report "I won".
2. **Still written outside `game`.** These fields are bookkeeping around rewards. Each one becomes a server endpoint in phase 3. Moving them into `rules.ts` is the first step of that phase.

3. **Echoes are not in the save.** Recorded walks and runs go straight to the server (`POST /v1/me/echoes`, table `echoes`) and other players' echoes are fetched per area. Nothing is stored in `SaveState`. Which echoes this browser has already shown or uploaded lives in localStorage (`pb-echo-seen`, `pb-echo-mine`), also outside the save. A guest's random id for the admin panel's guest list is `pb-guest-id` in localStorage.

## Things that only work inside claude.ai (replaced in phase 2)

- **Cloud save** (`state.ts`, `claude.use('db')`) becomes `GET` and `PUT /me/save` on the API.
- **Leaderboard** (`leaderboard.ts`) becomes `GET /leaderboard` and `PUT /me/leaderboard`.
- **Owner check** for observer mode and the one-shot button (`main.ts`, `claude.use('user').isOwner()`) becomes an `is_admin` flag on the player row, set for your Google account.
