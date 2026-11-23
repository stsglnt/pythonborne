# Hearthwood: helping instead of fighting (spec)

Status: **done** (2026-11-23), phases 1-5. Pythonborne is not touched by anything here.
Built with these calls (open for Stan to change): see "As built" at the end.
Related: `docs/hearthwood.md` (the game), `docs/hearthwood-matrix.md` (what it teaches).

## 1. Why

Hearthwood already *says* "befriend" and "nap", but the screen is still a duel: a creature with a
hearts bar, your hero holding a sword, "You take 18 damage". This spec keeps the whole question
engine (camps, bosses, phases, phantoms, co-op, scaling) and changes the fiction and the picture:

> Every creature has a problem. Every right answer helps a little. Grumps have a big project, and
> you finish it together. Nobody is hit, nobody is hurt, and at the end they smile and give you
> something for your burrow.

### Goals
- No fighting anywhere in Hearthwood: no weapons, no damage words, no enemies, no killing.
- Same learning loop and the same questions. No content rewrites, no server changes in phases 1-4.
- Progress you can *see*: creatures visibly feel better, and your own burrow fills up as you learn.

### Non-goals
- No changes to Pythonborne (hero, battles, wording).
- No change to the question mix or the skills matrix.
- No new question types (write-it-yourself stays off in Hearthwood).

## 2. The new words (glossary)

Everything below is presentation; ids, save fields and the server keep their current names.

| Today (engine name) | In Hearthwood |
|---|---|
| Battle / fight | **Helping** (a help session) |
| Enemy / camp monster | **A neighbour in trouble** (camp creature) |
| Enemy hearts / boss HP bar | **Task meter** ("Untangled 3/6", "Lanterns lit 40%") |
| Hit / critical hit | **Help** / **Brilliant idea!** (3 right in a row) |
| Player HP | **Energy** (leaf icons); wrong answers tire you a little |
| Death | **A little nap** (already: wake at the hearth, embers kept) |
| Boss | **A grump's big project** |
| Boss phase II | **The tricky part** |
| Boss attack + code dodge | **Oops! Catch it!** (something tips over; read the code to catch it) |
| Felled / Befriended banner | **"Pip feels much better!"** / **"A new friend!"** |
| Retreat | **Take a break** |
| Sword / weapon | **Tool** (watering can, ladle, lantern, broom, wrench, quill) |
| Flask | **Elderflower cordial** (restores energy) |
| Ward | **Lucky clover** (the next slip costs nothing) |
| 50/50 | **Old Tom's hint** (two wrong answers fade away) |
| Scroll | **Notebook page** (shows the explanation's first line early) |
| Skip Flask I/II/III | **Ask a friend** (I/II/III) |
| Phantoms (missed questions) | **Forgotten notes** (paper notes that drift back after 1/3/7 days) |
| Daily omen | **Morning tea** (three questions with a cup of tea) |
| Mimic chest | **A shy chest** (asks you questions before it opens) |
| Stele guardian | **Stele keeper** (wants a chat before you read the map) |
| Coliseum | **The Village Fair** |
| Proving Tower | **The Endless Bake-off** |
| Duel Pit | **Friendly match** |
| Embers | stay **embers** (from the hearth) |

## 3. The help session (replaces the battle screen in Hearthwood)

Implemented as a **cosy mode of the existing battle** (`ui/battle.ts`), not a new system, so
scaling, phantoms, items, co-op and the server rules keep working.

### 3.1 Layout
- **Stage (left/top):** the neighbour stands in their *task scene* (see 4.1: a tangle of yarn, a
  pot on a stove, a stack of crates…). Your animal stands beside them holding a tool, seen from
  behind like today, but *next to* the creature, not facing off.
- **Task meter** above the creature: a soft bar or row of icons named after the task
  ("Untangled", "Warmed up", "Sorted", "Lit"). It fills; it never drains.
- **Energy** in your corner: leaf icons instead of a red HP bar.
- **Question panel:** unchanged shape and controls (numbers, items, timers stay generous).

### 3.2 What happens on an answer
| Event | Today | Hearthwood |
|---|---|---|
| Right | hero swings, enemy loses a heart | you use your tool, the task scene moves one step forward (a knot comes undone, a crate is stacked), the meter fills, the creature reacts (sparkle, little hop) |
| Brilliant idea (3 in a row) | critical hit | the step counts double, confetti of leaves, the creature cheers |
| Wrong | "You take N damage" | **a slip**: the tea spills, a crate wobbles, the yarn re-tangles a little, and you lose energy (60% of Pythonborne, see 3.2.1). The meter doesn't go back on a slip, but a nap resets it. Line: "Oops, not quite. Let's look at it together." |
| Heavy miss (confident wrong) | phantom soon | "That one will come back as a forgotten note." |
| The "why?" follow-up | recover half the damage | "Get it right and you get some energy back." (same mechanic) |
| Energy reaches 0 | death | "You're worn out. Time for a little nap." Banner: A LITTLE NAP. Wake at the hearth, embers kept (already built). The creature says "Come back when you've rested!" |
| Task meter full | enemy felled | finish scene (4.4), "Pip feels much better!", reward card |

### 3.2.1 Wrong answers must cost something (decided by Stan)
Cosy does not mean free. A slip has to sting enough that you want to get better, so wrong
answers keep real consequences. The words are gentle, but the cost is real:
1. **Energy:** every slip costs energy (60% of Pythonborne's damage, as today). Run out and you nap.
2. **A nap undoes the task:** napping mid-help means the job "falls apart overnight". The task
   meter goes back to zero and you start that neighbour again after resting (as losing a fight
   works today). Embers are kept (already built), but the work is lost.
3. **Fewer embers:** a slip breaks your streak (no "Brilliant idea"), and help sessions pay embers
   per right answer only, so slips simply earn less.
4. **Stars:** every finished help is rated by slips: 0 slips = ★★★, 1-2 = ★★, more = ★. It is shown
   on the finish card, in Realm progress and on the camp's map label. Stars come from the camp's
   existing best score (`quests[id].best`), so nothing new is stored. **★★★ on a camp gives the gold
   version of its burrow gift** (the same item with a golden trim). Grumps work the same with
   phase 1 + phase 2 slips.
5. **Forgotten notes:** every missed question comes back after 1/3/7 days (already built), and a
   confident wrong answer comes back first.
6. **Grumps grumble:** on a slip in a grump's project, the grump's mood steps back one state
   (happy → softening → grumpy) and they mutter ("Hmph. That's not how my mother did it."). It is
   only a picture, but it shows that the slip mattered.

### 3.3 Wording rules
- Never: hit, damage, kill, fell, enemy, attack, die, death, blood, weapon, slay.
- Use: help, step, slip, tired, nap, project, tricky part, friend, neighbour.
- Wrong-answer lines rotate (8-10 of them), kind and short:
  "Oops, not quite.", "Close! Have another look.", "Hmm, the crate wobbles.", "A little spill. No harm done.", …
- Verdict lines are data (`content/forest/helping.ts`), not hard-coded in `battle.ts`.

### 3.4 Timers and pressure
- Camps: no clock (as today in Hearthwood: no poison lakes).
- Grumps: keep the generous boss clock, framed as "the kettle is boiling" (a small kettle fills
  instead of a countdown bar). Running out = a slip, not a strike.
- "Oops! Catch it!" (boss code reads, today's dodge): the grump knocks a jar off a shelf and a
  short "What is printed?" snippet appears on the jar. Picking the right output catches it (no
  energy lost); picking wrong = the jar breaks (a slip). Same mechanic, same snippets.

### 3.5 Scaling (unchanged rules, new words)
Hidden difficulty stays as in `game/difficulty.ts` (Hearthwood already has no brutal sets).
A neighbour far from the hearth whose realm you haven't learned yet asks harder questions; the
dialog says "Pip looks *really* muddled today" instead of hinting danger.

## 4. Task scenes and reactions

### 4.1 Task kinds (a small reusable library)
Each kind is one procedural renderer in `ui/arena.ts` (or a new `ui/taskstage.ts`) with
`draw(progress 0..1, time)`, `step()` (right answer), `slip()` (wrong answer) and `finish()`.

| Kind | Scene | Right answer | Slip | Finish |
|---|---|---|---|---|
| `untangle` | a big knot of yarn/string around the creature | one loop comes free and rolls into a ball | the ball rolls away and comes back | a neat ball of yarn, creature stretches |
| `sort` | jumbled jars/books/keys on a shelf | an item flies to its place | a jar teeters, settles | tidy labelled shelf |
| `cook` | a pot on a little stove | an ingredient drops in, steam puff | a splash over the rim | a bowl of stew, steam heart |
| `stack` | crates or stones to build | one more crate lands | the top crate wobbles | a finished tower/bridge |
| `light` | unlit lanterns or fireflies in jars | one lantern lights | it flickers | all lit, soft glow |
| `deliver` | a pile of letters/parcels | one is stamped and sent off by bird | a letter blows away and is caught | an empty mailbag, creature waves |
| `mend` | a broken thing (fence, kite, clock) | one part fixed | a screw drops | it works (kite flies, clock ticks) |
| `grow` | a bare garden patch | a sprout grows | a watering-can splash misses | flowers bloom |
| `tidy` | leaves, mud, scattered things | swept into a pile | the wind scatters a few | spotless spot |
| `calm` | (glade spirits) dim candles in a ring | one candle lights | a candle gutters | all candles lit, spirit smiles |

### 4.2 Creature reactions
Camp creatures are 16 px CC0 monster sheets (we can't redraw them), so reactions are **overlays**:
- **Emote bubble** above the head: `?` muddled → `…` thinking → `!` idea → `♥` happy. Changes at 0%,
  33%, 66%, 100% of the meter.
- **Hops and wiggles:** a small hop on each step, a shiver on a slip (tween only).
- **Props on the creature that disappear step by step** (leaves, string, a sock, mud spots),
  drawn by the task kind.

Grumps (bespoke 48 px art in `art/bosses-forest.ts`) get **three drawn states**: grumpy (frown,
folded arms), softening (one eyebrow up), happy (smile, blush). Switch at 0%, 50%, 100%.
Glade spirits get two: dim and glowing.

### 4.3 Tools (instead of the sword)
- In help sessions, the arena draws your tool where the sword is today (`Arena.drawHero`), and
  the "swing" is a tool animation (pour, stir, sweep, hold up).
- Each task kind picks its tool: `cook` → ladle, `grow` → watering can, `light` → lantern,
  `tidy` → broom, `mend`/`stack` → little wrench/mallet, `sort`/`deliver` → quill, `untangle` → paws
  (no tool), `calm` → candle.
- On the map, Space becomes **Tend** (same key, same effects): trims bushes (today's "cut"),
  turns marked trees into firewood (already built), opens chests. The swing art becomes a small
  leaf swish in your scarf colour. The map hint reads "Space: tend".

### 4.4 Finish scene (camp cleared)
2-3 seconds over the stage: the task completes (yarn ball, bowl of stew), the creature does a
happy hop with a heart, then the reward card:
> **Pip feels much better!** · +100 embers · *Pip gives you an Acorn Lamp for your burrow.*

## 5. All 20 neighbours (camps)

| Camp | Creature (sheet) | Their trouble | Task kind | Meter | Burrow gift |
|---|---|---|---|---|---|
| `hh-basics` | Pip, the Muddled Mouse (Mouse) | mixed up her pantry labels | `sort` | Sorted | Acorn Lamp |
| `hh-funcs` | The Squirrel Who Hoards Keys (MouseBlack) | can't find which key opens what | `sort` | Keys matched | Key Rack |
| `hh-idioms` | Sir Tidy, the Particular Raccoon (Racoon) | his workshop is a mess | `tidy` | Tidied | Little Workbench |
| `hh-langs` | Shellby, the Well-Travelled Turtle (KappaGreen) | postcards from far lands to deliver | `deliver` | Sent | Postcard Wall |
| `hh-git` | The Knotted Hedgehog (Bamboo) | tangled in garden string | `untangle` | Untangled | Ball of Twine |
| `lm-react` | Flutter, the Butterfly of Many Parts (ButterflyBlue) | a mobile of paper parts to hang | `stack` | Assembled | Paper Mobile |
| `lm-hooks` | Hook, the Dragonfly Who Remembers (Butterfly) | lost track of what changed in the garden | `grow` | Replanted | Window Box |
| `lm-angular` | Glimmer, the Lantern-Bearer (LanternGreen) | lanterns for the fair are dark | `light` | Lit | Green Lantern |
| `lm-signals` | Ripple, the Pond Skater (LanternRed) | ripples need calming before the boat race | `calm` | Calmed | Toy Boat |
| `lm-tests` | Doctor Clover, the Careful Frog (HeartGreen) | the bridge needs checking plank by plank | `mend` | Planks checked | Lily-pad Rug |
| `rc-sql` | Burrowby, the Bookkeeping Mole (Panda) | ledgers out of order | `sort` | Filed | Ledger Shelf |
| `rc-pg` | Echo, the Bat Who Counts in the Dark (BlueBat) | needs an index for his big book | `sort` | Indexed | Card Catalogue |
| `rc-cache` | Puddle, the Axolotl Who Forgets on Purpose (Axolot) | cold box full of old snacks | `tidy` | Fresh | Cold Box |
| `rc-queues` | The Ferry Newts (AxolotBlue) | a pile of messages for the ferry | `deliver` | Ferried | Message Bottle |
| `rc-design` | Wisp, the Lantern of the Long Tunnels (Spirit) | tunnel signposts point the wrong way | `mend` | Signs fixed | Tunnel Map |
| `wh-docker` | Barnaby, the Bear Who Packs Crates (Bear) | crates to pack and stack | `stack` | Packed | Packing Crate Table |
| `wh-k8s` | The Windmill Mice (YellowsBat) | windmills stopped turning | `mend` | Turning | Tiny Windmill |
| `wh-ops` | Kestrel, the Weather-Watcher (Fish) | weather vanes need reading | `light` | Forecast ready | Weathervane |
| `wh-llm` | Hoot, the Owl Who Predicts the Next Word (Spirit2) | half-finished letters to finish | `deliver` | Letters finished | Owl Inkpot |
| `wh-ai` | Quill, the Robin With a Robot Friend (ButterflyBlue) | robot friend needs a tune-up | `mend` | Tuned | Wind-up Robot |

Sheets stay as today; names may need tiny edits so the trouble reads well (e.g. "The Ferry Newts"
already fits). Questions do not change.

## 6. The grumps' big projects (bosses)

Phase 1 = the easy steps, phase 2 = **the tricky part** (today's hard questions). Meter = project
progress. "Oops! Catch it!" uses today's boss code reads.

| Boss | Grump | Project | Kind (phase 1 → phase 2) | Catch it! | Finish | Gift (gear stays) + burrow piece |
|---|---|---|---|---|---|---|
| `hh-tangle` (field) | Thistlewick | free him from every garden he rolled through | `untangle` → `tidy` | a flowerpot rolls off his back | he unrolls, very relieved | Berry Satchel + Hedgehog Doorstop |
| `hh-boss` | Bramwell | sort the great oak's pantry before winter | `sort` → `cook` | a jar of honey slides off the top shelf | he tastes the stew and almost smiles; then really smiles | Thinking Cap, Clover the Pony + **Armchair** |
| `lm-flaky` (field) | Flicker | help her glow steadily | `light` → `calm` | she blinks off and a jar tips | a steady glow | Firefly Lantern + Firefly Jar |
| `lm-boss` | Madame Lumina | relight every lantern of the fair | `light` → `mend` (fix the broken ones) | a paper lantern drifts loose | the fair lights up, music starts | Willow Wand (tool) + **Lantern String** |
| `rc-croak` (field) | Old Croak | deliver a year of stuck mail | `deliver` → `sort` | a mailbag tips into the pond | an empty bag, a happy croak | Lucky Pebble + Pond Jar |
| `rc-boss` | Grandmother Morel | rebuild her ledger of every burrow | `sort` → `mend` | a ledger slides off her cap | she reads it, adjusts her glasses, beams | Glow-Mushroom Lamp + **Bookcase** |
| `wh-hoot` (field) | Professor Hoot | finish the three books he's reading | `deliver` → `sort` | a book topples off the pile | he closes the books, satisfied | Owl Pillow |
| `wh-boss` | Captain Nimbus | pack and launch the cloud-ships | `stack` → `mend` | a crate tips off the gangplank | the fleet sails, she salutes | Weathervane Compass, Cosy Jumper + **Window to the Sky** |

Grump art: three states each (4.2). Grump intro text is rewritten to describe the project and the
mood ("He harrumphs. Winter is coming and the pantry is a disgrace."). Rank-up banner stays.

### 6.1 Glade spirits (hidden places)
The trial before them stays (it's a platform game, no fighting). The spirit encounter becomes
**a quiet talk**: task kind `calm`, candles in a ring light up with each right answer. Phase 2 is
"the deeper question". Reward cosmetics stay, plus a burrow piece each (Kettle, Round Door Mirror,
Reading Nook, Lighthouse Lamp).

## 7. Other encounters in Hearthwood

| Encounter | New framing | Mechanic change |
|---|---|---|
| Forgotten notes (phantoms) | paper notes drifting near the hearth; "read" one to re-answer | none (same spaced repetition) |
| Morning tea (daily omen) | three questions over a cup of tea at the hearth; the ember becomes a **teapot that fills** | none |
| Shy chest (mimic) | the chest asks three questions before it opens; no jumping, no teeth | swap art to a blushing chest; "Fanged Coffer" text replaced |
| Stele keeper | a friendly creature by the stele who wants a chat | same quiz; words only |
| Village Fair (Coliseum) | stalls instead of a coliseum | words + light skin |
| Endless Bake-off (Proving Tower) | one bake after another; how many can you finish | survival: "foes" become bakes (cake, pie, bread) and the meter is "baked"; losing all energy = "the oven needs a rest" |
| Friendly match (Duel Pit) | a quiz race against a bot or a friend's ghost at the fair | words only; "You won!" / "So close, well played!" |
| Wildlife | already harmless | — |
| Neighbours (NPCs) | already never harmed | — |

## 8. The Burrow (your home)

### 8.1 What it is
A cosy room under the oak that fills up as you learn. Every neighbour you help, grump you
befriend, shrine you medal at and glade you find gives you a piece of furniture, a plant or a
picture. It's the main *visible* reward of Hearthwood.

### 8.2 Where and how it's shown
- A round green door next to the Hollow's hearth: "Your burrow". Interact (E) to go in.
- Shown as a **single-screen room view** (DOM overlay with a canvas, like the Character screen),
  not a Phaser map: cheaper, works on phones, no map generation.
- The room has **fixed slots**: back wall (3 pictures/shelves), window (1), floor left/right
  (2 big furniture), rug (1), table (1 small item), mantel (2 small items), garden outside the
  window (3 plants). Tap a slot → choose from the items you own that fit it.
- Your animal sits in the armchair once you have it. Befriended neighbours **visit**: up to two
  random friends sit in the room each time you open it, with one line each.
- The room's window shows the realm you're currently in (meadow light, Deeps glow, Heights sky).

### 8.3 Items (≈40)
- 20 neighbour gifts (section 5), each with a **gold version for ★★★** (3.2.1), 8 grump pieces (section 6), 4 glade pieces (6.1).
- 8 shrine plants (bronze = seedling, silver = bush, gold = flowering): one per shrine.
- Starting items: a little bed, a rug, a teacup.
- Each item: id, name, short line, slot type, art (procedural pixel art, 16-32 px).

### 8.4 Rewards and economy
- Items are **owned once, never lost** (like charms): `Unlock` kind `'decor'` in `game/rules.ts`,
  granted by the same claims that already exist (`camp-cleared`, `boss-defeated`, `secret-boss`,
  `shrine-medals`). No new claim reasons needed.
- Gear stays (its effects matter for balance). The burrow is *added*, not a replacement.
- A small comfort perk: **resting in a burrow with 10+ items placed** gives "Well rested":
  +10% embers for the next 20 answers. Optional; see decisions.

### 8.5 Save and server
- `SaveState.decor?: Record<string, true>` (owned) — server-owned later (phase 3 claims), with
  default `{}` and a loader migration.
- `SaveState.burrow?: { placed: Record<string, string> }` (slot → item) — client-owned, like `look`.
- `docs/STATE.md` and `docs/API.md` updated; `rules.test.ts` covers decor unlocks.

## 9. Co-op in Hearthwood

- The server stays authoritative and unchanged; only the client words and pictures change.
- Phantom → **helper**; "summon" → **invite**; host/phantom HP → **energy**.
- Debate/lock-in → "Agree on an answer together"; elimination charges → **hints**; revive →
  **"Your friend brings you a cup of tea"** (same streak rule).
- Resonance bonus ("both right and agreed") → **"Great teamwork!"** (the step counts more).
- The finish scene shows both animals celebrating with the creature.
- Chat presets get cosy alternatives in Hearthwood ("Nice one!", "Let's think", "I'm not sure").

## 10. Architecture

- **`content/forest/helping.ts`** (new): per camp/boss/spirit `HelpSpec { kind: TaskKind; meter: string; trouble: string; finish: string; gift: string }`, wrong/right/finish line pools, item renames. Keyed by quest/boss id so `types.ts` and the exported server content don't change.
- **`ui/taskstage.ts`** (new): task-kind renderers (4.1), emotes and creature props (4.2), tools (4.3). Drawn by `Arena` when `BattleOpts.help` is set.
- **`ui/battle.ts`**: `BattleOpts.help?: HelpSpec`. When set: meter instead of foe hearts/bar, energy leaves, verdict lines from the pool, "Take a break", item renames, catch-it framing for code reads. No change to the numbers or the flow.
- **`ui/arena.ts`**: `drawHero` draws the tool instead of the sword when in help mode; the foe is placed beside the hero; the stage draws the task scene.
- **`ui/coopBattle.ts`**: the same help-mode switch for shared sessions.
- **`world/World.ts`**: passes `help` for camps/bosses/spirits in Hearthwood; pre-fight dialog "Help Pip" / "Not now"; finish scenes; Space = Tend; burrow door; encounters in section 7.
- **`ui/burrow.ts`** (new) + **`art/decor.ts`** (new): the room view and item art.
- **`art/bosses-forest.ts`**: three states per grump, two per spirit.
- **`game/rules.ts`**: `Unlock` kind `'decor'`, granted alongside existing rewards; tests.
- **`content/forest/matrix.ts`**: unchanged.

## 11. Phases

| Phase | What | Effort | Done when |
|---|---|---|---|
| 1. Words and tools | glossary everywhere in Hearthwood (battle, banners, dialogs, menu, help, items), meter + energy UI, tool instead of sword in the arena, Space = Tend, "Help Pip" dialogs, verdict line pools | small | no fight word appears anywhere in Hearthwood (a test greps the forest UI strings); battles read as helping |
| 2. Task scenes and reactions | 10 task kinds, emotes, creature props, finish scenes, catch-it jars, grump 3-state art, spirit 2-state art | medium-large (mostly art) | every camp, grump and spirit shows its scene and reacts on right/slip/finish |
| 3. The Burrow | door, room view, slots, ~40 items with art, decor unlocks, visitors, (optional) Well rested | medium-large | clearing a camp adds its gift; placing items persists; old saves load with an empty burrow |
| 4. Other encounters | morning tea teapot, shy chest, stele keepers, Village Fair, Bake-off, Friendly match | small-medium | each encounter uses the new words and art |
| 5. Co-op words and polish | helper/invite/tea revive/teamwork, chat presets, two-animal finish scene, sound/feel pass | small | a two-browser co-op session in Hearthwood reads as helping together |

Every phase: all AGENTS.md checks, play-test in the browser, Pythonborne paths still start and
switching keeps every save, then commit and push to `phase-2`.

## 12. Tests to add
- Unit: help-mode verdict lines never contain fight words (list in 3.3).
- Unit: every Hearthwood camp, boss and spirit has a `HelpSpec` with a known task kind.
- Unit: decor unlocks are granted once by camp/boss/secret/shrine claims, never lost, and an old save loads with `decor = {}`.
- Unit: burrow placement only accepts owned items in a matching slot.
- Unit: stars from slips (0 → 3, 1-2 → 2, more → 1); ★★★ grants the gold gift once; a nap resets the task meter and keeps embers.
- Existing paths/rules tests keep passing (Pythonborne battles unchanged).

## 13. Decide before building (Stan)
1. ~~Energy and slips~~ **Decided:** wrong answers cost something (section 3.2.1): energy, the task resets on a nap, fewer embers, star ratings with a gold gift for ★★★, forgotten notes. Open: should ★★★ also be needed for the grump's gold burrow piece, or only for camps?
2. **Burrow vs gear:** keep all gear and add the burrow on top (specced), or turn some gear (Satchel, Lantern, Pebble…) into burrow items? *Recommended: keep gear, add the burrow.*
3. **Well rested perk** (+10% embers after resting in a furnished burrow): in or out? *Recommended: in, small.*
4. **Burrow view:** single-screen room (specced, cheaper, phone-friendly) or a walkable Phaser room? *Recommended: single screen.*
5. **Visitors** in the burrow: befriended neighbours drop by (specced). Keep?
6. **Co-op visits:** later, let a friend visit your burrow? (Not in these phases.)
7. **Names:** "Helping", "Energy", "Tend", "Forgotten notes", "Morning tea", "Village Fair", "Endless Bake-off", "Friendly match" — ok or change any?
8. **Order:** build phases 1 → 5 in order, or the Burrow (3) earlier because it's the biggest motivation boost?

## As built (2026-11-23)

Phases 1-5 are built. Where the build differs from the text above:
1. **Stars are stored** in `SaveState.helpStars` (`claim('help-stars')`). `quests[id].best` counts right answers only, and a won camp always has 6, so it can't tell slips apart.
2. **★★★ gold gifts** apply to camps **and** grumps (open question 13.1). Glade spirits and shrines have no gold copy.
3. **Brilliant idea** (3 in a row) shows the line and the big sparkle, but camps keep today's numbers (a step stays one step; bosses keep their 1.5× critical). Section 10 said "no change to the numbers"; 3.2 said "counts double". Numbers won.
4. **Notebook page** keeps the scroll's mechanic (places the next correct line) under the new name.
5. **Shy chest** asks 3 questions (Pythonborne's mimic needs 2).
6. **Grump moods** are drawn as an overlay (brows, mouth, blush) on the existing 48 px art, using face positions in `art/bosses-forest.ts` (`FOREST_FACES`), not three separate drawings.
7. **Decisions taken as recommended:** keep all gear and add the burrow (13.2), "Well rested" in at +10% for 20 right answers (13.3), single-screen burrow (13.4), visitors kept (13.5), names as in section 2 (13.7), all phases built together (13.8).
