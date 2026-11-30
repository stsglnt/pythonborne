# Pythonborne

A souls-like, top-down pixel RPG for learning Python. Walk the map, fight enemy camps (quizzes), temper your weapon at the Forge (real Python, run in the browser), and take on bosses that are open from the start, but brutal if you skip the camps.

## Repository layout

| Folder | What it is |
|---|---|
| `client/` | The game: Vite, Phaser and TypeScript. The content authoring source is `client/src/content/`. |
| `server/content/public/` | Questions as JSON, without answers. Generated with `npm run export`. |
| `server/content/private/` | Answers, solutions and hidden tests. Only the server reads these. |
| `server/` | The FastAPI backend (phase 2). |
| `docs/` | `STATE.md` (who owns which state) and `API.md` (the contract between client and server). |

All game rules that change progress or the economy go through `game` (`client/src/game/service.ts`), which runs `client/src/game/rules.ts`. Scenes and UI never change embers, items or progress directly.

## Run it

```bash
cd client
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/index.html (the game) and dist/tracker/index.html (Study Quest), scripts in dist/assets/
npm run check      # validate content (needs python3)
npm run test       # rule tests (vitest)
npm run export     # regenerate ../server/content/public and ../server/content/private
npm run typecheck
```

## Study Quest tracker (/tracker)

A separate study page: Python topics with links, MARK STUDIED, a quiz per topic and a retention bar for reviews. Open it with the 📜 Study Quest button (bottom-left, the sign-in screen, the game picker or the menu); the game is saved first. Same Google sign-in as the game. It never changes game progress or the leaderboard. Details: `docs/tracker.md`.

## Install as an app (PWA)

The live site can be installed like an app. Chrome or Edge on a computer: the install icon in the address bar. Android: "Install app" in the browser menu. iPhone/iPad (Safari): Share, then "Add to Home Screen". The app opens full screen with its own icon.

- `client/public/manifest.webmanifest`: name, colours, icons. `client/public/sw.js`: the service worker.
- The page is always fetched fresh first, so a new deploy reaches installed players on their next start. The saved copy is used only when the network fails. Sign-in, saves and the API always use the network.
- Icons are pixel art drawn in code: `npx tsx scripts/make-icons.ts` writes `client/public/icons/`.
- `npm run build` copies `public/` next to `dist/index.html`. The game's scripts are hashed files in `dist/assets/`: Phaser and Supabase have their own (they rarely change, so players keep them cached across deploys), and rarely used parts (hidden cities, trials, Duel Pit, Coliseum, cinematics, the Burrow) load on demand and are fetched in the background once the world is running (`src/lazy.ts`).
- The service worker keeps `/assets/` files in their own cache (saved copy first, the newest 60 kept). `public/_headers` tells Cloudflare browsers may keep them for a year.
- If a deploy lands while someone is playing and their page asks for a file that no longer exists, the game saves and reloads quietly (`vite:preloadError` in `src/main.ts`).
- The game (`/`) and the Study Quest page (`/tracker/`) are cached separately, so opening one never replaces the other's offline copy.
- The service worker is registered only in production builds (the live site, or `npm run preview` on localhost), never in `npm run dev`.

## How the game works

| System | Rule |
| --- | --- |
| **Camps (quests)** | 8 questions drawn from a pool of ~15. Land 6 hits to clear. Wrong answer = −20 HP. Replays allowed (half embers). A felled foe stays where it fell, grey and lying on its side with a banner; talking to it asks whether to descend to the underworld and face it again. Slain bosses also stay, grey and on their side. |
| **Mastery** | Each cleared camp = +1 region mastery → +10% damage vs the region's bosses, −5% damage taken. |
| **Bosses** | Open any time. Damage per hit = 8 × (1 + 0.1·mastery + 0.05·(STR−1) + 0.05·weapon). Phase II at 50% HP uses hard questions (predict output, spot the bug, order lines). 3 correct in a row = critical (×1.5). |
| **HP & death** | HP persists between fights. Campfire restores HP + flasks. Death drops unspent embers where you fell. Walk back to recover them. Die again first and they're gone. |
| **Embers & levels** | 10 per correct answer (20 vs bosses, 15 vs phantoms). Spend at the campfire: +1 Vigor (+10 max HP) or +1 Strength. |
| **Phantoms** | Every wrong answer becomes a phantom, due after 1 → 3 → 7 days (Leitner boxes). Answer it right at each step and it rests. The Phantom Bell at the campfire calls them early. |
| **No repeats** | A question one enemy asked is not asked by any other (camp, stele keeper, chest, boss, duel) for about a day and a half. Only if a fight runs out of fresh questions does it reuse the ones asked longest ago. Phantoms and the daily omen are reviews, so they still bring back what you missed. All paths and Hearthwood. |
| **Forge** | Write code that passes tests (Pyodide in the browser). Each pass = weapon +1 and 150 embers. Hint Scroll reveals a hint. The solution unlocks after 2 failed runs. |
| **Items** | Flask (heal 40%), 50/50, Ward (blocks one wrong answer), Hint Scroll. In-game only. |
| **Sword (Space)** | Cuts bushes (regrow on rest; small chance of embers, a Skip Flask I or a torn Python Tricks page). Withered trees and cracked rocks always break and hold fixed loot. 5 normal-looking trees are hollow. |
| **Skip Flasks I/II/III** | Skip one question in battle: I = entry, II = up to specialist, III = any level. Counts as a hit, no embers. Questions take `level: 'entry' \| 'specialist' \| 'expert'` (default entry). |
| **Chests** | 7 visible + 9 hidden inside breakables. Contents: Python Tricks tip, backend tip, fun fact, a break (restores HP/flasks), or a **Fanged Coffer**, a chest with teeth that attacks at once (no retreat: win 2 hits or die; drops a Skip Flask). Tips collect in the Tome at the campfire. Tips live in `src/content/tips.ts`. |

Saves go to `localStorage`. When running as a published claude.ai artifact, saves also go to your private per-user artifact database. Signed-in players save to their account, so progress follows them between devices (the old save code is gone from the menu).

## Path of the Full-Stack (story & gear)

You play a frontend developer (Angular + TypeScript) learning the backend. Clearing sections earns gear that shows on your character (map and battle arena) and has a small effect:

| Gear | Earned by | Effect |
| --- | --- | --- |
| Frontend Cape | Start | Your origin (`</>` on the back) |
| Try/Except Shield | Clear the exceptions camp | Catches the first wrong answer of every battle |
| Collector's Satchel | Fell the Hoarder (data structures) | +1 flask |
| Pythonista Hat | Fell Ouroboros (Python Core) | +10% embers |
| Yieldmane (steed) | Fell Ouroboros | Press **H** to ride, ×1.9 speed (no sword while mounted) |
| Ashwing (dragon) | Fell Pyrrhax in the Cradle's hidden grove | Press **F** to fly: ×3 speed, over trees, water and walls; land on open ground |
| Decorator Cloak | Fell Metamora (Deep Python) | +10% boss damage |
| Messenger Boots | Fell Restorius (Web Services) | +20% walk speed, gold boots look |
| Staff of Swift Routes | Fell Routhgar (FastAPI) | Crits after 2 correct in a row instead of 3 |
| Pack Mule | Fell the Deadlock Twins (SQL) | Follows you, +2 flasks |
| Replica Amulet | Fell Shardalis (NoSQL) | Every battle starts with a Ward |
| Lantern of Coverage | Fell the Flaky Colossus (Testing) | Hollow (secret) trees glitter |
| Architect's Compass | Fell Solidra (Design) | +1 Skip Flask II per rest (max 3) |
| Full-Stack Armor | Fell Nimbrax (Networking/Cloud/Security) | Unlocks the Full-Stack Armor look |

Gear art is defined as pixel strings in `src/game/gear.ts` (8 frames matching the hero strip).

## Map, study prompts and survival arenas

- **Zoom:** mouse wheel, `+` / `-`, or the buttons bottom-right. `M` toggles a whole-map overview with labels for every camp, boss, forge and the Proving Grounds.
- **Before each fight** the camp shows *Good to learn before this fight* (from `STUDY` in `src/content/python-core/deep.ts`) and a hidden, copyable **study prompt** (works with any AI assistant) (`src/content/prompt.ts`). The prompt asks for a structured explanation (big picture, concepts with runnable examples, TS→Python table, gotchas, idioms, a real-world example, a cheat sheet) and explicitly no quiz.
- **Survival arenas** (from any camp, or at the Proving Grounds east of the campfire): one topic, endless waves. Every monster has the usual 6 hearts, hits 2 harder each wave (up to +20), and you heal 10 HP between waves. Uses the camp's questions plus a deeper pool (`DEEP`, ~12 extra per topic), recycled endlessly. Practice only: no death penalty, HP and flasks restored, 5 embers per correct answer, records saved per topic, and misses still become phantoms.

## Biomes

Harder topics live in harsher lands (`biomeAt` in `src/world/map.ts`):

| Biome | Where | Camps | Vibe |
| --- | --- | --- | --- |
| Cradle Meadows | South, around the campfire | Zen & control flow, stdlib, exceptions | Green, gentle |
| Amberwood of Collections | West | Lists/tuples, sets/dicts, the Hoarder | Autumn forest, falling leaves |
| The Scarlet Dunderwaste | East | Functions & classes, magic methods, Serpent's Anvil | scarlet rot: crimson ground, red swamp, rising spores, red sun |
| Ashen Approach | North, before Ouroboros | Comprehensions, the boss gate | Grey ash, dead trees, drifting ash |

Wildlife (`src/world/fauna.ts`, purely decorative): sheep in the meadows, deer in Amberwood, rot rats in the Dunderwaste, crows in the ash. They wander near home, graze, make the odd noise, and scatter when you get close (crows fly off and come back later). Herds were halved (about 3–6 animals per biome) so they get in the way less. Two sword blows fell an animal (the first stuns it briefly); it keels over and fades, and leaves 3 embers. Felled animals come back when you re-enter the land (`Fauna.strike()`).

Each biome has its own tile palette (tileset = all biomes side by side), its own battle arena scene, an ambient particle effect, a screen tint and a Souls-style area title when you enter it.

## Character screen (C)

**Character:** pick the Custom Hero (fully customisable, below) or one of 83 ready-made heroes from the [Ninja Adventure asset pack](https://pixel-boy.itch.io/ninja-adventure-asset-pack) by Pixel-boy, released as **CC0** (licence in `src/art/NINJA_ADVENTURE_LICENSE.txt`). The shrine creatures and wanderers use the same pack (`src/art/monsters.ts`, `src/art/chars.ts`). They have a 4-frame walk in all 4 directions. 11 of them join only after a boss falls (e.g. Gold Knight after Ouroboros, Demon Skeleton after Pyrrhax). Sheets are embedded in `src/art/chars.ts` (64×64: columns down/up/left/right, rows = walk frames). Picking any wardrobe piece switches back to the Custom Hero.

A Souls-style screen with a rotating preview, stats (attributes, combat, knowledge, gear) and a wardrobe, all **purely cosmetic**:

- **Appearance:** skin (6 tones), hairstyle (short, long), hair colour (8), plus 8 one-click presets. Helms and hoods hide the hair; hats sit on top of it.
- **Head:** helms (Steel, Bronze, Obsidian and boss/tower colours), hoods (Wanderer's Hood and boss colours), the Pythonista Hat (fell Ouroboros) and the Lamplighter's Tricorn on the Angular path
- **Chest:** a belted tunic or a long coat, in many colours (some from bosses and the Proving Tower)
- **Legs:** trousers with boots or plated greaves, in many colours
- **Shield:** none, Oak Buckler, Kite Shield, the Serpent Crest Shield with the Python sign (fell Ouroboros) the Crimson Crest Shield with the Angular sign (fell Vicar Hoistwell) or the Neon Sigil Shield with a glowing AI spark (fell Mirrorface on the Neon Path), carried in the off hand. Old saves that had the Try/Except Shield start with the kite shield on.

In Pythonborne the Custom Hero is the classic 16×16 knight again (`src/art/hero16.ts`: the original rows, head pieces, hairstyles and gear overlays from before the 24 px chibi redraw, which Stan didn't like). Every item is drawn again, so the whole old wardrobe (bandana, beanie, crowns, antlers, the Angular masks and halos, all hairstyles) is back. Shields are drawn small on the off arm. Each 16 px frame sits centred at the bottom of the shared 24 px frame (`HF`), so the map, battle (cropped back to the old size), co-op, echoes and previews all read the same strip. `src/art/hero.ts` (the 24 px parts) is kept but no longer drawn in Pythonborne; Hearthwood draws its animals instead (`src/art/critters.ts`). The ready-made Ninja Adventure heroes keep their own 16 px size.

**Weapon arts** (`src/game/weapons.ts`): the weapon you hold changes how your swing looks. Pick it in the Character screen (Weapon slot); it is purely visual, like the wardrobe (`look.weapon`). Blades cut arcs, axes chop with sparks and a shake, daggers strike twice, spears thrust in a straight line, scythes sweep a crescent around you, and staffs and rods are magical: they cast a ring of runes or call down a bolt of lightning. You start with the Steel Sword; the rest drop from bosses and the forge, and a dialog offers to wield each new one: the Tempered Blade (forge +3), the Golden Blade (finale), the path's staff (its great enemy's staff gear), and per path: Python (Ember Axe of the Hoarder, Fangs of Ouroboros, Metamora's Moon Scythe, Frost Spear of the Shards, Nimbrax's Storm Rod), Angular (the Coercer's Cleaver, Hoistwell's Rapier, Saint Zoneward's Censer, Scythe of the Waning Moon), Neon (Hawker's Twin Knives, Mirrorface's Mono-Katana, Mnemos' Memory Rod). Hearthwood keeps the plain swing.

Echoes never look like you: a real other player's echo dressed exactly like you gets a random outfit that differs from yours. Your own recordings are never replayed to you.

## Battle arena

Fights open a pixel-art pseudo-3D arena (`src/ui/arena.ts`): forest for camps, a vault for the Hoarder and Fanged Coffers, a colosseum for Ouroboros, mist for phantoms. Over-the-shoulder view of your knight; slash / magic / critical effects on hits, claw marks on hurts, ward and shield blocks, a phase II red aura.

## Project layout

```
src/
  content/               ← everything the game teaches
    types.ts             ← Question / Quest / Boss / Forge / Region types
    index.ts             ← list of regions + "coming soon" gates
    python-core/         ← Region 1
      quests-a.ts, quests-b.ts   (8 camps)
      bosses.ts                  (field boss + region boss, phase II pools)
      forges.ts                  (6 coding challenges)
  world/World.ts         ← Phaser scene: map, movement, interactions, fight orchestration
  world/map.ts           ← procedural map layout (paths, arena, fog gate)
  ui/                    ← DOM overlay: battle, campfire, forge, dialogs
  game/state.ts          ← save state, formulas, phantom scheduling, persistence
  art/                   ← procedural pixel art (no external assets)
scripts/check-content.ts ← content validator
```

## Adding questions

Add to a quest's `questions` array. Answers are shuffled at runtime, so `answer: 0` (first option correct) is the convention.

```ts
{ id: 'seq16', type: 'mcq', q: 'What is printed?', code: 'print([1, 2][-1])',
  options: ['2', '1', 'IndexError', '[2]'], answer: 0,
  explain: 'Negative indexes count from the end.' },
{ id: 'h23', type: 'order', tier: 'hard', q: 'Order the lines…',
  lines: ['line 1', 'line 2'], explain: '…' },
```

Ids must be unique (phantoms are tracked by id). Run `npm run check` after editing.

## Paths (separate worlds)
The menu (Esc) is kept short: Character, gear, progress, Tome, journal, leaderboard, switching path or game, help and start over. Co-op and the Coliseum have their own buttons on the bottom bar; the map is the zoom (− / +, or M).

At a new game you pick a path; at any campfire, or from the menu ("Switch path or game"), you can switch. Each path is its own world with its own save: level, embers, gear, lands and bosses. Nothing carries over except your looks. The other paths' saves sleep inside the same save file (`SaveState.paths`).

- **The Python Path**: the nine lands described below.
- **The Angular Path**: eight gothic, lamplit lands (Bloodborne-inspired art, same mechanics): JavaScript (the Lamplit Ward, the first land), TypeScript, HTML & CSS, Angular (the biggest land), Reactivity (RxJS + signals), the Network (HTTP, realtime, CORS, web security, auth, storage), Testing & Quality, and Architecture & Delivery (patterns, state, build tools, monorepos, CI/CD, Node, AI in daily work). Content lives in `client/src/content/angular/`; forges run JavaScript in a Web Worker (`ui/jsrun.ts`) instead of Pyodide.
  It has its own gear (a hunter's kit), looks, boss art, brutal sets, 16 shrines (mini-games in `minigames/games-ng.ts`), 8 wanderers, chest tips (the Lamplit Tome and lore of the web), a hidden city (the Old Ward, `content/angular/oldward.ts`, drawn by the same platformer with its own theme) and its own leaderboard.
- **The Neon Path** (LLM engineering, `llm` in code): three districts of a rain-soaked, retro-future neon city (inspired by old neon-noir films; every name is original). You are a Tracer among synthetic people ("sims"). Skills matrix and design: `docs/llm-path.md`. Content lives in `client/src/content/llm/`; forges run Python (Pyodide) like the Python path.
  - **The Rainline** (`ai-rain`): tokens, how an assistant is made, sampling, hallucinations and jagged intelligence, prompting, structured prompts, daily use, coding with AI, the API. Great enemy: Mirrorface, the Confident Liar.
  - **The Memory Vaults** (`ai-vaults`): context engineering, embeddings, RAG, Karpathy's LLM Wiki pattern, tool use, MCP, agent patterns, evals. Great enemy: Mnemos, the Memory Forger.
  - **The Maker's Ziggurat** (`ai-spire`): transformer internals, pretraining, post-training, inference, prompt vs RAG vs fine-tune, security, production, agentic engineering at scale. Great enemy: Paragon, the Last Model.
  It has its own gear (a Tracer's kit, with the Neon Courser and the Glidecar as mounts), looks, boss art (`art/bosses-ai.ts`), brutal sets, 6 shrines (`minigames/games-ai.ts`), 3 wanderers, chest tips (the Tracer's Notebook and Laws of the Machine), a neon UI skin (`body.path-llm`), its own ranks (Analog Drifter → Prompt Tracer → Context Runner → Neon Engineer) and its own leaderboard. It has no hidden city: its first district hides a stairwell instead.

### Hearthwood: the second game
At a new game the first screen asks which tale to walk: **Pythonborne** (everything above: dark, hard, three paths) or **Hearthwood**, a cosy fairy-tale forest (`forest` in code). Hearthwood is a separate game in the same engine with its own save, its own leaderboard and its own look: you walk as a little forest animal (fox, rabbit, stoat, badger, bear cub, hedgehog or mouse) through four realms and become a software engineer. Design: `docs/hearthwood.md`. Skills matrix (also in game as the **Skills Map**): `docs/hearthwood-matrix.md`. Content: `client/src/content/forest/`.
- **Thimblewick Hollow** (`hw-hollow`): Python basics, functions and errors, Pythonic habits and tools, Go and ideas every language shares, git and teamwork. Grump: Bramwell, the grumpy badger.
- **Lanternmeadow** (`hw-meadow`): React, React hooks and data, Angular, signals and RxJS, testing and Playwright. Grump: Madame Lumina, the lantern moth.
- **Rootcellar Deeps** (`hw-roots`): SQL, Postgres and MySQL, Redis and NoSQL, RabbitMQ and Kafka, designing systems. Grump: Grandmother Morel.
- **Windwhistle Heights** (`hw-heights`): Docker and CI/CD, Kubernetes, observability and cloud, how LLMs work, AI coding tools (Claude Code, Codex). Grump: Captain Nimbus, the heron.
It is gentler: your sword never harms a neighbour or an animal (they hop aside), a chopped tree becomes a stump with a neat pile of firewood beside it (nothing goes to waste), wrong answers land at 60%, running out of HP is a nap by the hearth (embers stay with you), no poison lakes, no brutal sets, no write-it-yourself questions, nobody gets lost. Bosses are befriended, not felled. It has a storybook UI skin (`body.path-forest`), cream mist instead of dark fog, 8 shrines (`minigames/games-forest.ts`), 4 wanderers, 4 hidden glades whose spirits ask about life and craft, chest tips (the Engineer's Pocketbook and Hearth Wisdom: true tips on rest, walks, eyes, breaks), animal + scarf wardrobe, Goosey the wild goose as a flying mount, and ranks Curious Sprout → Hollow Helper → Meadow Maker → Burrow Builder → Hearthwood Engineer.

**Helping instead of fighting** (spec: `docs/implementation-specs/003-hearthwood-helping.md`). Nobody fights in Hearthwood. A camp is a neighbour in trouble with one little job (sort the pantry, untangle the string, light the lanterns…), a boss is a grump's big project, a glade spirit is a quiet talk. The engine underneath is the same battle (`ui/battle.ts` with `BattleOpts.help`), so numbers, phases, phantoms and co-op are unchanged; only words and pictures change:
- The job sits on the stage between you and the neighbour and moves one step forward with each right answer (10 kinds in `ui/taskstage.ts`: untangle, sort, cook, stack, light, deliver, mend, grow, tidy, calm). A task meter fills ("Sorted 3/6"); it never drains. You hold a tool (ladle, watering can, lantern, broom, wrench, quill, candle) instead of a sword.
- Wrong answers are slips: something wobbles or spills and you lose energy (leaf icons; 60% of Pythonborne). Run out and you nap at the hearth; the job falls apart and you start that neighbour again. Grumps grumble on a slip and their face goes back to grumpy.
- Neighbours show a mood bubble (? … ! ♥) and lose the leaves and string stuck on them as you help. Grumps have three moods drawn over their face (grumpy, softening, happy); spirits dim and glow.
- On the map you can always see who you have helped: a helped neighbour hops happily with a pink heart above, a ring of flowers at its feet and its stars underneath; a neighbour still in trouble has a "?" bubble. Befriended grumps stay where they were (in Pythonborne the felled boss vanishes) with the same heart, flowers and stars, and talking to them is just a friendly chat.
- Every finished help gets stars from slips: no slips ★★★, one or two ★★, more ★ (`claim('help-stars')`). ★★★ on a camp or grump gives the golden copy of its burrow gift, once.
- Boss code reads become "Oops! Catch it!" (a jar tips over; pick what the code prints to catch it). The boss clock is "the kettle".
- Items: Elderflower cordial, Old Tom's hint, Lucky clover, Notebook page, Ask a friend. Phantoms are forgotten notes (paper notes on the map), the daily omen is morning tea (a teapot by the hearth fills a little each day), the mimic is a shy chest (3 questions, no teeth), stele guardians are keepers who want a chat, the Coliseum is the Village Fair, the Proving Tower is the Endless Bake-off, the Duel Pit is a friendly match. Space is "tend" (a leaf swish). Co-op says helper, invite, "your friend brings you a cup of tea" and "great teamwork" (`keepCosy` in `content/forest/helping.ts`).

**The Burrow.** A round green door next to the Hollow's hearth opens your burrow (`ui/burrow.ts`, art in `art/decor.ts`, items in `game/decor.ts`): a one-screen room with 13 spots (back wall, window, mantel, floor, rug, table, and a garden outside the window). Every neighbour gives a piece of furniture, every grump and glade spirit a bigger piece, every shrine a plant that grows with your medal (seedling, bush, flowering); a little bed, a rag rug and a teacup are yours from the start. Pieces are never lost (`claim` grants them alongside the usual rewards). Tap a spot to choose what goes there. Your animal sits in the armchair once you have it, and two befriended neighbours drop by each time. Fill 10 spots and rest at the hearth to wake up **well rested**: +10% embers for the next 20 right answers.

## The world: 9 regions

Each region is its own 64×48 map. The **east gate** opens once the region's great enemy falls; the **west gate** always leads back. Every campfire you've rested at is linked: **Campfire → Fast travel**. Matrix progress at the campfire has a tab per region.

| # | Region | Look | Covers | Great enemy |
| --- | --- | --- | --- | --- |
| 1 | The Cradle of Syntax | Meadows, autumn, scarlet rot, ash | Python Core | Ouroboros |
| 2 | The Starlit Athenaeum | Moonlit castle of star-glass towers | Deep Python: object model, decorators, generators, context managers, imports, memory/GC, async, concurrency/GIL, tooling | Metamora |
| 3 | The Gilded Citadel | Golden domes and white stone | Web services: HTTP, REST/Richardson, OpenAPI, auth, JWT/OAuth/OIDC, TLS, WebSockets | Restorius |
| 4 | Thunderspire of Routes | Rain and lightning castle | FastAPI: routing, Pydantic, DI, middleware, auth, ORM, testing, background tasks, versioning | Routhgar |
| 5 | The Relational Depths | Underground river under a false night sky | SQL & PostgreSQL: entry to expert (joins, ACID, indexes, isolation, EXPLAIN, deadlocks) | The Deadlock Twins |
| 6 | Frostpeaks of the Shards | Snowfields (Mountaintops) | NoSQL: MongoDB, Redis, CAP/BASE, wide-column, sharding/replication | Shardalis |
| 7 | The Emberworks | Lava and anvils | Tooling & testing: venv/pip/poetry, linters, unittest/pytest, mocks, TDD | The Flaky Colossus |
| 8 | The Architect's Bloomwood | Golden blossoms | Design: OOP, SOLID, GoF patterns, architecture, Big O | Solidra |
| 9 | The Cloudreach Ruins | Ancient ruins in the sky | Networking, Docker, AWS/Azure, security & OWASP | Nimbrax |

Region content lives in `src/content/<region>.ts` (built with the small DSL in `dsl.ts`); `layout.ts` places camps on fixed slots and `map.ts` generates the map from the region's `style` (`wild` / `castle` / `cavern`) and `theme` (biome palette 4–11). Battle backdrops for each region are in `src/ui/arena.ts`, boss sprites come from `makeBoss()` in `src/art/sprites.ts`.

## The Eternal City (hidden, below the Cradle)

One ordinary-looking tree deep in the Cradle's forest edge sheds faint blue sparks and can be cut with the sword (`placeLift()` in `src/world/map.ts`, sparks in `liftHint()` in `World.ts`). Behind it waits a lift: ride it down through the shaft until the cavern opens onto a ruined city under a false starry sky (`playDescent()` in `src/city/platformer.ts`).

Down there it's a side-scrolling rooftop run of about 2–3 minutes (`src/city/level.ts`, an ASCII map): jump gaps and ledges, stomp or dodge skull and bat spirits, avoid spirit flames, pass 5 spirit lanterns (only lights, not checkpoints). **No saving:** you have 5 lives, a hit or a fall puts you back on the last safe ground, and losing all 5 starts the run over from the beginning (so does leaving). Arrows/WASD + Space, E to interact; on phones there are on-screen buttons.

- **Two optional wardens** sit up on side ledges (the Warden of the Old Print and the Warden of Floored Division): quiz fights about porting Python 2 to 3 (`src/content/legacy.ts`).
- **No final boss.** The **root door** waits at the far end: stepping through it leads to the next land (the Rootway). To open the next land this way you have to finish the run; there is no quiz on the way except the optional wardens.
- **The old chest and the unseen hammer** (`T` in the level, just past the fourth lantern): the chest gives 300 embers, a Skip Flask II and a Ward (once per save). Nothing hangs over it that you can see, but lingering beside it (opened or not) wakes a hammer far behind the roofs: grit sifts down and the view rumbles for about half a second, then the hammer comes out of the dark toward you, passes through the chest and slams into the screen (shake, flash, cracked glass). Step back at once and it misses; stay and it throws you off the roof. It strikes once per life: dying or riding down again resets it.
- The backdrop has a two-tier aqueduct (with a broken stretch) and a temple citadel with Greek columns on a sheer cliff, drawn once offscreen (`makeAqueduct()`, `makeCastle()`).
- Reaching the root door the first time: 800 embers, a Skip Flask III, +1 flask and the **Ancestral Antlers** headpiece. Losing a warden fight counts as a death at the lift; falling or being hit never does.

## Shrines (18 mini-games)

Every region has two shrines by the roadside: a glowing stone with a creature beside it (marked ✦ on the map). Each is a 30–90 s arcade game with bronze/silver/gold medals; losing costs nothing. Code: `src/minigames/` (runner in `core.ts`, games in `games-a/b/c.ts`).

| Region | Shrines |
| --- | --- |
| Cradle of Syntax | Type Catcher (what type does it evaluate to?), Indent Rhythm (indent lines as they reach the bar) |
| Starlit Athenaeum | Event Loop Juggler (resume coroutines whose I/O finished, never block), Generator Fishing (call next() exactly as many times as it yields) |
| Gilded Citadel | Status Code Archery (2xx/3xx/4xx/5xx), Packet Courier (DNS → TCP → TLS → request, only the steps needed) |
| Thunderspire of Routes | Router Maze (first matching FastAPI route, 404 or 405), Dependency Plumber (rotate pipes from get_db to the endpoint) |
| Relational Depths | Binary Search Duel (find a row in ≤ 7 guesses), Join Matcher (pair rows for an INNER JOIN) |
| Frostpeaks | Hash Ring Balance (consistent hashing, no node over capacity), Cache Keeper (keep hot keys, evict cold ones) |
| Emberworks | Flaky Test Whack (smash flaky tests, spare real failures), Pipeline Simon (repeat lint/test/build/deploy) |
| Bloomwood | Big-O Race (which algorithm finishes first/last for this n), Pattern Memory (pair GoF patterns with what they do) |
| Cloudreach Ruins | Container Tetris (bin-pack containers by CPU/memory), Firewall Defense (block injections, XSS, floods; let users through) |

**Rewards:** first bronze = 150 embers + Ward; first silver = Skip Flask II + two 50/50s; first gold = Skip Flask III + two Scrolls; every run = 10 embers. Gold at all 18 unlocks the Golden Raccoon hero. The campfire's "Shrines & wanderers" page shows your medals.

## Wanderers (NPC quests)

You can also strike a wanderer with your sword (not in Hearthwood, where they just hop out of the way). The first two blows only make them plead; the third fells them. Their last words begin with “Why...?”, and they drop 250 embers, never their charm (`hitNpc()` in `World.ts`).


One souls-style wanderer per region (`src/content/npcs.ts`). Their monologue names a shrine exactly as it appears on the map and describes one camp's monster, e.g. Abel: *"the many-headed serpent in the purple lake, the one that hashes everything it swallows"* = the Hash Hydra. Win any medal at that shrine and clear that camp, then talk to them again for a **charm** (equip one at a time in the character screen):

| Wanderer | Shrine + monster | Charm |
| --- | --- | --- |
| Abel, the Ledger-Keeper (Cradle) | Falling Values + Hash Hydra | Steady Hourglass: +5 s on question clocks |
| Sister Oriel (Athenaeum) | Spinning Plates + Event Loop Siren | Bell of Non-Blocking: 15% chance a wrong answer does no damage |
| Bram, the Old Herald (Citadel) | Archers' Shrine of Replies + Verb Gargoyle | Seal of Two Hundred: +15% embers |
| Hettie, Who Laid the Pipes (Thunderspire) | Pipes + Dependency Djinn | Plumber's Flask: flasks heal 60% |
| The Unmatched Row (Depths) | Pairs + Join Hydra | Ring of Matching Keys: first wrong answer per fight deals half damage |
| Yuki of the Cold Store (Frostpeaks) | Melting Keys + Redis Revenant | Frost Charm: phantoms hit half as hard |
| Rusty the Smith (Emberworks) | Flickering Tests + Fixture Fiend | Ember of Green Builds: +4 HP per correct answer |
| Archivist Lin (Bloomwood) | Remembered Patterns + Pattern Phantom | Petal of Swiftness: walk 15% faster |
| Nox, the Last Wall (Cloudreach) | The Last Wall + OWASP Hydra | Mapmaker's Eye: hidden groves are marked on the map |

If you fell the region's great enemy before finishing their quest, most wanderers die (only the Unmatched Row and Nox survive); you can search their remains for 200 embers, but the charm is lost.

## Difficulty (hidden from the player)

- **Harsher numbers:** max HP is 40 + 10 × Vigor (50 at the start) and a wrong answer at a camp costs 30, so two mistakes kill a fresh character. Vigor adds 10 HP per level; Strength adds 8% boss damage per level.
- **Camps** (`src/game/difficulty.ts`): danger = distance from the campfire (0 for the nearest camp, 1 for the farthest) × the share of the region you have NOT cleared. Higher danger picks harder questions (expert, code, ordering) and, from 0.45 up, a write-it-yourself question.
- **Bosses:** rush in with little cleared and phase II becomes mostly write-it-yourself questions (3, or 5 when almost nothing is cleared, plus 2 in phase I). Clear the whole region and phase II shrinks to 3 questions, phase I picks easier ones and the boss hits 25% softer. The boss screen never mentions any of this.
- **Write-it-yourself questions** (`src/content/writes.ts`, one per camp, 63 in total): Python runs in the browser with Pyodide and is checked with asserts; SQL runs in SQLite (Pyodide's sqlite3) and your rows must match the solution's; short code lines and commands (FastAPI, Docker, Redis, az/aws...) are compared ignoring case, spaces and quote style. 150 s on the clock in the tower. If Python can't load (offline), the question counts as skipped. `npm run check` executes every solution.
- **Fewer than half the camps cleared:** the great enemy's questions come from every camp of the land in turn, the hardest ones first (deep questions included), so the whole land is tested. **No camp cleared at all** (whatever your level), or no levels and at most one camp: the brutal opening below.
- **The hidden wyrm** (Pyrrhax, in the Cradle's grove) guards the dragon, so it is harder than the land's great enemy and doesn't soften with mastery: 320 HP, only the hardest questions, phase II mixes its own hard set with 4 brutal questions and 2 write-it-yourself tasks, and it hits 30% harder.
- **Unprepared for a great enemy** (`unprepared()` in `src/game/difficulty.ts`): if you cleared no camp in the land, or never levelled up past what the land expects (level 2 for the Cradle, two more levels for each later land) and cleared at most one camp, the region's main boss opens with 4 ridiculously hard questions (`src/content/brutal.ts`: things like `t = ([],); t[0] += [1]`, `hash(-1) == hash(-2)`, HTTP 425, `NOT IN` with a NULL), phase II is the rest of them plus write-it-yourself tasks, and it hits 25% harder. You are meant to fall. Every brutal snippet is run by `npm run check` and must print exactly the correct answer.

## The Proving Tower and the clock

Survival arenas (at each camp or the Proving Grounds) are a tower: one monster per floor, and between floors you watch yourself climb one level. Every tower question is on a calmer clock than elsewhere: **45 s** for a plain question, **60 s** when it has code to read, **80 s** to order lines, and Racing Sand can halve it, down to 20 s (`towerTimeFor()` in `src/ui/battle.ts`). When the clock runs out the monster strikes and the clock restarts on the same question. A Ward absorbs a timeout hit.

A few camps in every region (every 4th camp from the third, `content/index.ts`) stand in the middle of purple poison lakes, on the poison itself. The battle itself shows it: the ground becomes a purple lake with ripples at both fighters' feet, popping bubbles and drifting toxic mist (`paintLake()` / `drawPoison()` in `src/ui/arena.ts`). They have no question clock; instead the poison drains **1 HP every 5 s** while you think (7 s for ordering lines, 12 s for write-it-yourself), paused while you read the answer (`poisonEvery()` in `src/ui/battle.ts`). It can kill you. Poison is walkable, and the game never says so up front. Wading through it slows you to 75% speed (not while flying). Lakes are solid pools carved by `placePoison()` in `src/world/map.ts`; roads end at the shore and you wade in.

## Hidden groves

Every region hides a small grove walled in by trees. One of those trees can be cut with the sword, and it looks exactly like the others (the Lantern of Coverage makes it glitter). The grove is covered by canopy until you cut your way in. Inside: 8 chests of facts and tips, and in the Cradle of Syntax an optional boss, **Pyrrhax, the Hidden Wyrm**: 8 expert-level Python gotchas (mutable defaults, late binding, `finally` overriding `return`, banker's rounding…). Beat it for Ashwing, a dragon you can fly. Groves are generated in `placeGrove()` in `src/world/map.ts`.

## Where to today? (every start)

Every time the game is opened, the game picker comes first: Pythonborne or Hearthwood (then the Python, Angular or Neon path), or the Study Quest tracker. The one played last is marked **Last played** with its level and land; Enter carries on with it. Choosing it just continues; choosing another switches, keeping every save. Badges: the Python and Angular paths are marked **Skills matrix** (their topics follow a real developer skills matrix); the Neon Path and Hearthwood are marked **Experimental** (a question may now and then miss the mark). It shows once per page load (`World.startPick`).

## The opening

A new game starts with a short cinematic (`src/ui/cinematic.ts`): five painted scenes with words that appear line by line (the two kingdoms of the Web, the Thinking Engines awakening, frontend artisans called to backend duties, the nine lands, waking by the fire), then the title. Each scene moves on by itself; a tap or Enter goes to the next one sooner.

## Ranks

Your official position on the Path is set by how many lands' great enemies you have felled (`RANKS` in `src/game/state.ts`): Frontend Wanderer → Squire of Syntax → Adept of the Deep → Courier of the Web → Knight of Endpoints → Keeper of Tables → Warden of the Cache → Artisan of the Workshop → Architect of Systems → Full-Stack Paladin. It shows in the HUD, on the Character screen and on the leaderboard, and a "NEW RANK" banner marks each promotion.

## Campfires

The Cradle's campfire stays in the middle of the land. In every later land the campfire stands right by the western entrance you arrive through (`campfireOf()` in `src/game/state.ts`).

## The Coliseum (quick menu: P or the ⚔ Coliseum button)

On the map the Proving Grounds are now a small coliseum building (`makeProvingGrounds()` in `src/art/sprites.ts`): tiers of seats with spectators around a sand floor, an arcaded outer wall of two storeys, a portcullis gate and banners on the rim. You walk around it and talk at its gate.


The leaderboard (Hall of Wanderers), the Duel Pit and the Proving Tower share one coliseum-styled hub that opens from anywhere outside a fight (`src/ui/coliseum.ts`); the campfire and the Proving Grounds still lead there too.

## The Duel Pit (Proving Grounds)

A race against a rival (`src/ui/duel.ts`), drawn in a coliseum with tiers of arches, banners and a cheering crowd. Choose one of three rival knights (bots, from Squire Lint to The Recursive Knight) or **a wanderer's ghost**: a real player from the leaderboard, whose ghost races at the pace and accuracy their own duels recorded (each duel you fight updates your own duel stats on the board). Live duels against someone online at the same moment are not built yet.
1. **Warm-up:** you both play the same shrine mini-game (one from a land you've visited). Your best run counts; the rival's medal is rolled from its skill. Each medal of difference is a 4-second head start in round 2.
2. **The race:** a little arena with both fighters face to face. Answer multiple-choice questions; every right answer fires a bolt that lands a strike (5 to win), every wrong answer stuns you for 7 seconds (stars circle your head, and the time counts). The rival answers at its own pace, makes its own mistakes and gets stunned too. Both clocks are shown.
Winning pays 120 / 240 / 400 embers (plus a Skip Flask II the first time you beat The Recursive Knight); losing costs nothing. Your record is kept in the save (`duels`). Wrong answers become phantoms as usual.

## Echoes (other wanderers' footsteps)

When you are signed in, now and then a faint, pale figure walks past you on the map. It is a few seconds of another player's walk through the same land, recorded earlier: not live, no name, and it fades away if you walk up to it. At most two at a time, roughly one every two minutes, only in the land you are walking. In the hidden platformer cities at least one ghost always runs beside you whenever anyone else has run that city; one that falls behind or races ahead catches up to where you are.

Your own walks are recorded the same way (short stretches, at most one upload every two minutes; your whole run in a hidden city). Echoes never walk near hidden ways, decoys or hidden groves, and those steps are never recorded. Each recording is shown to you once: your browser remembers which walks it has replayed (60 days) and the server never sends them again, so no ghost repeats the same steps; when a land runs out of new walks it stays empty. You never meet your own echo. In the hidden cities, runs you have not seen come first. Echoes appear only where other players have walked: with nobody else, the land stays empty. Playing signed out (no server) shows no echoes at all. Code: `src/world/echoes.ts` (map), `src/city/platformer.ts` (runs), `src/game/echo.ts` (helpers), server `app/routers/echoes.py`.

## Leaderboard (optional)

At the campfire, **Leaderboard** shows how far other wanderers have come: lands cleared (and the furthest one), feats (🐉 the hidden wyrm, 🦌 crossing the hidden city, 🥇 gold shrine medals) and the date they started, with no time-played figures. Anyone signed in can look at it; you appear on it only if you tick *Show my progress on the leaderboard*, and you can pick the name shown (default `Wanderer-XXXX`). Unticking removes your entry.

Ranking (`rank()` in `src/game/leaderboard.ts`): more lands cleared first; then more feats; then pace, i.e. the days from starting to felling your latest great enemy (faster first); players who haven't felled one yet are ordered by who started earlier. Each player writes one document, `leaderboard/<their id>`; the database rules (declared on the artifact) let everyone read that collection and each person write only their own entry; rows read back are validated before showing. Entries refresh when you rest or fell a great enemy. Note: the platform only lets people inside the owner's organization write data, so visitors from outside who open the public link can view the board but not join it (their progress stays in their browser).

## Testing one-shot (owner only)

In every fight the artifact's owner (checked with `claude.use('user').isOwner()`, or running on localhost) sees a purple **⚡ One-shot (testing only)** button that defeats the current enemy (or tower floor) at once. Everyone else never sees it. `src/game/admin.ts` holds the flag.

## Observer mode (admin only)

The owner of the published artifact (and anyone running it on `localhost`) sees an **Observer** button at the top. It flies you over any region: walls don't block you, nothing fights you, nothing is saved, and a dropdown jumps between regions. **Exit observer** puts you back where you were. Other players never see the button, so the game stays a real run for them.

## Charms and amulets (accessories)

Charms come from wanderers; amulets from monsters, shrines and strange places. Both are drawn as small pixel accessories (rings, signet rings, pendants, brooches, a hanging fang: `src/art/accessories.ts`). You start able to wear **one charm and one amulet**. Every great enemy (a land's main boss) you fell grants one more slot, and you choose whether it is a charm slot or an amulet slot (asked right after the victory, or on the Character screen if you skipped it). With every slot full, putting a new one on takes off the oldest. Several amulets stack: their multipliers multiply (`charmSlots()`, `amuletSlots()`, `toggleCharm()`, `toggleAmulet()` in `src/game/state.ts`; `amuletMods()` in `src/content/amulets.ts`).

Skip Flasks: at most **2 skips per fight**, however many flasks you carry.

## Amulets

Every amulet trades one strength for another (`src/content/amulets.ts`; effects applied in `src/ui/battle.ts`). Swap them on the Character screen; map labels start hidden (press L). The campfire journal lists hints for the ones you haven't found.

| Amulet | Effect | Where |
|---|---|---|
| Glass Fang | ×2 damage dealt and taken | first clear of the exceptions camp (Cradle poison lake) |
| Gambler's Die | before each answer pick Heavy (×2/×2) or Guarded (×0.5/×0.5); a Heavy miss comes back as a phantom right away | the Hoarder (Cradle field boss) |
| Veil of Recall | choices hidden for 6 s: recall first; ×1.5 if you don't lift it early | an Eternal City warden |
| Racing Sand | every fight timed at half the clock; ×1.75 damage | any gold shrine medal |
| Mirror of Errors | missed questions return at the end of the fight; right the 2nd time = ×2 and +10 HP | lay 10 phantoms to rest |
| Rising Chord | +25% damage per correct answer in a row (to ×2); a miss on a 3+ streak hurts ×1.5 | the REST camp (third land poison lake) |
| Blood Pact | no flasks in battle; ×1.5 damage and embers | defeat a Fanged Coffer |
| Thin Thread | half max HP; double embers | the operations camp (fourth land poison lake) |
| Tortoise Shell | half damage dealt and taken | die five times |

In heart fights (camps, phantoms) a multiplier of 1.5 or more takes two hearts and anything lower still takes one, so a weak amulet can never make a camp unwinnable.

## Learning helpers in battle

- **Why prompt**: after missing a choice or order question you pick which of three explanations fits the right answer (the wrong two are explanations from other questions in the same fight). Get it right and you recover half the damage.
- **Code-read attacks**: in boss fights, after 3–5 questions the boss winds up an attack and shows a short "what does this print?" snippet. The four outputs are four dodge directions (arrows / WASD / 1–4 / tap). Right = dodge and riposte for half damage; wrong or 15 s timeout = you take the hit (and it becomes a phantom). Lands with little Python code borrow snippets from the first two lands, so old topics keep coming back.
- **Other ways to write it**: after a correct write-it-yourself answer, about half the time (at most once per fight) you also see another correct idiom. 24 alternatives exist; `npm run check` runs every one against the same tests.

## The daily ember

At any campfire, *Tend the ember* starts a three-question omen once a day: due phantoms first, then questions from the cleared camps you miss most, mixed across lands. Each day you face it the ember grows (to 7) and pays 20 × level embers plus one extra flask until you next rest. A missed day dims it by one; it never resets to zero. The campfire visibly glows brighter with the ember level.

## Map steles and the fog over the map

Each land is split into three uneven territories with wavy borders (a warped, weighted Voronoi around three seeds: `territories()` in `src/world/map.ts`; one territory always holds the campfire), drawn as one seamless cloud over the whole land, and **all three start under it**, the campfire's included, both in normal play and on the zoomed-out map (M). You can walk anywhere; only a circle around where you stand (about 6 tiles) shows through, and the fog closes again behind you (`fogFollow()` in `World.ts`). Each section has one stone **map stele** (`placePillars()`, 3 per land), and a stele shows on the fogged map only once you've passed near it (then it stays marked). Only the stele in the campfire's territory can be read straight away; the other two are each watched by a **Keeper of the … Reaches** (named after its territory) (an easy fight: 3 hits from entry-level questions of that land, 15 HP per miss). Beat the keeper and the stele is yours. Read one (E) and the view pulls back while the cloud lifts from that territory for good, along its soft, ragged border ("MAP FRAGMENT"). Labels in fogged spots stay hidden; a gold dot shows where you are.

## Proving Tower drops

The ⚔ Coliseum menu (P) has a third tile, **The Proving Tower**, which opens the topic picker for the current land (`World.provingTower()`). After a run that cleared at least 3 floors there is a chance of a drop (20% + 8% per floor cleared, up to 90%; `World.towerDrop()`):
- **Tower-only garb** (most likely): Gladiator's Helm, Tower Laurel, Arena Tabard, Nightfloor Mantle, Arena Sandals and Iron Shins (`unlock: { tower: true }` in `src/game/look.ts`, tracked in `s.towerDrops`). You can wear it at once or later on the Character screen.
- **A charm or amulet you don't own yet**, only after clearing 5+ floors. Charms go into a free slot if there is one.
- Once everything is found, a consolation: embers (10 per floor), or sometimes a Skip Flask I after 8+ floors.

## Duels are scoped to one land

Before picking a rival in the Duel Pit you choose a land among those you have opened (the newest is preselected). Both sides then answer only that land's questions, and the warm-up is one of that land's shrine games (`DuelArea` in `src/ui/duel.ts`). Ghosts are listed only for lands their player has reached (`reach` = furthest land felled + 1). The warm-up is a single run: after it, the only button is Continue (`playMini(..., { once: true })`).

## Great enemies: one design each

The eight generated great enemies are no longer recolours of one shared body. Each has its own drawing in `src/art/bosses.ts`, built from shaded, outlined shapes (`Pen.shape`):
- **Metamora:** a floating sorceress with a rune halo, working three class-cubes on threads.
- **Restorius:** a gold herald with shield, plume and a trumpet whose banner reads 200.
- **Routhgar:** a patchwork hulk of stitched, mismatched plates, with cables ending in glowing endpoints.
- **The Deadlock Twins:** two hooded wardens chained to one padlock, each holding the key the other needs.
- **Shardalis:** an ice serpent split into floating crystal partitions.
- **The Flaky Colossus:** a cracked stone giant crumbling at one arm, its core half pass, half fail.
- **Solidra:** a duellist with five glowing blades fanned behind her.
- **Nimbrax:** a thundercloud dragon with lightning and packets swirling around it.

The Hoarder, the serpent, the hidden ember wyrm and Elderhorn kept their own art.

## Clocks, and the Draught of Unhurried Thought

Racing Sand (and any future amulet) may shorten clocks, but never below **20 s** (`MIN_CLOCK` in `src/ui/battle.ts`); without amulets the shortest clock is 25 s (great enemies). Boss wind-ups (read the code to dodge) give you 30 s.

Great enemies are now fought against a fair clock: 25 s for a plain question, 35 s with code, 45 s to order lines, 150 s to write code (`bossTimeFor()`). Their difficulty comes from the questions, not the time.

In every land one camp, picked at random but stable per land (`draughtCamp()` in `src/game/state.ts`), drops a **Draught of Unhurried Thought** when you first clear it. With it, that land's great enemy has no clock at all, wind-ups included. The boss intro shows which clock applies, and hints at the Draught when you don't have it yet.

## The ending

When the last great enemy falls (every land cleared), `World.finale()` plays a short ending (`playFinale()` in `src/ui/cinematic.ts`). The storm breaks, the hero is given the full-stack attire and a golden blade, and the two kingdoms are joined. It closes on a "YOU ARE FULL STACK · Now go build something." card with your stats.

You keep:
- **The Full-Stack attire**, put on automatically: Full-Stack Helm, Full-Stack Armor and Full-Stack Greaves.
- **The Golden Blade of the Full Stack**: your sword slash is twice as large, solid gold, with a glow and rising sparks.

## Companions you can hide

The deer-like animal that follows you is the **Pack Mule** (from the Deadlock Twins: +2 flasks). It now has its own grey mule sprite with red saddlebags. On the Character screen (C), Gear lists "leave at camp" for the mule and "hide" for the Collector's Satchel and the Try/Except Shield. Hidden gear keeps working; it just isn't drawn. That screen also had a bug where the look tabs (head, chest…) could be rebound to the slot-pick buttons. It is fixed.

## Hidden places (spoiler-free)

Every land after the Cradle hides a way down to a secret place, the same kind of secret as the Eternal City. A faint glitter gives it away. Down there you get a small arcade trial. Nothing keeps your place in it: every run starts from the beginning. At its far end waits a treasure the first time (the reward that spirits used to guard) and a door to the next land, and only that land. Lands you have walked can then be reached any time from a campfire (fast travel) or through the roots at an opened hidden way. Locations, trials and answers are in `SPOILERS.md`; don't open it if you want to find them yourself.

Code: `src/content/secrets.ts` (places and questions), `src/secrets/trials.ts` (the trials) and `World.enterSecret()`.

## Co-op (in progress)

The co-op spec lives in `docs/implementation-specs/001-coop-phantom-summoning.md`. So far:
- The Cradle's first camp is now **Iterath, the Wandering Interpreter**, a blue-and-gold wizard with a serpent staff and a hand mirror.
- On first defeat, Iterath gives the two co-op key items: the **Pyre of `__init__`** (lets others summon you) and the **Mirror of the REPL** (lets you summon others).
- They show on the Character screen under Key items. Summoning itself needs the server-side encounter work (phase 3) and the co-op phases from the spec.
