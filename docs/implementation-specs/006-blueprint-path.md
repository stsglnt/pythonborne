# 006: The Blueprint Path (system design and infrastructure)

Status: **milestone 1 done** (the Cellar is live); lands 2-6 not built

Asked by Stan on 2026-12-11, from the PRD "Pythonborne: System Design and Infrastructure Module".
Stan said: "if there is any question just assume something yourself". The assumptions are marked **(assumed)**.

## 1. What it is

A fifth path (`sd` in code), next to Python, Angular and Neon. You learn what each building block of a real
system is, when to use it, when not to, and how it breaks. Middle level: read a diagram, argue trade-offs,
review an AI-generated setup. No config syntax, no code in fights.

- **Theme (assumed):** Ironvale, a brass-and-steam city of the 1920s-30s. Blueprint-blue UI with brass trim.
  It fits the car you build and improve.
- **Lands (assumed order):** the Cellar (data stores), the Wire (networking), the Courier (async), the Gateway
  (APIs and security), the Engine Room (compute and delivery), the Watchtower (reliability). The PRD says
  build the Cellar first and finish it before the others, so milestone 1 is the Cellar alone.

## 2. Core principle: every answer has a price, and more than one answer can be right

System design rarely has one right answer. Every fight on this path shows both sides:
- **Rated answers.** Solution cards are rated *best*, *fine* or *poor*. Two cards can both be best. A fine
  card still hits, softly, and says what it missed.
- **Pick all that apply.** New question type `multi`: several options are right, each option carries its own
  one-line reason, shown after you answer, right or wrong. Exact set = hit.
- **The counterattack.** Whatever you pick, the enemy strikes back with that choice's downside (cache →
  stampede, replica → replication lag). You pick the mitigation.
- **Paid for nothing.** On the design board every component costs coins. Components that never saved you
  from anything are listed at the end as upkeep, and cost a little HP.

## 3. Three enemy tiers

| Tier | What it is | Mechanic | Length |
|---|---|---|---|
| Creature (camp) | one topic | normal battle with four formats: choice, **pick all that apply**, **trace** (order the stops of a request), **spot** (tap the broken box in a small diagram) | 1-2 min |
| Small boss (field boss) | a design decision | **Decision duel**: scenario → pick a solution card → counterattack → mitigation, three rounds | 4-6 min |
| Big boss (the land's boss) | a full system | **Design board**: requirements, estimates, build, chaos, trade-offs | 10-15 min |

### 3.1 Creature formats
- `mcq` as on other paths (the "when not to use it" questions are choice questions).
- `multi` (new): `options`, `answers` (indexes of every right option), `notes` (one reason per option).
- `order`: trace a request (user, DNS, CDN, load balancer, app, cache, database).
- `spot`: an `mcq` with `flow` (box labels in diagram order). The options are drawn as a chain of boxes with
  arrows; you tap the broken one. `answer: 0` stays the convention; `flow` sets the drawing order.

### 3.2 The decision duel (small bosses)
Each small boss has three **rounds**. A round:
1. **Scenario** with real numbers ("the same 200 products, 5,000 requests a minute, the page takes 4 s").
2. **Solve**: 4 solution cards. Best = 30 damage, fine = 15, poor = 0 and you take a hit.
3. **Counterattack**: the boss strikes with the failure mode of the card you chose. Three mitigations, one right.
   Right = +15 damage and you dodge. Wrong = you take a hit.
4. **Post-mortem line**: problem, your choice, what went wrong, the fix.

Boss HP 100, so you need mostly best cards and right fixes. After all rounds, they repeat shuffled once; a
second full pass without a kill means the boss withdraws ("come back stronger").

### 3.3 Pets (assumed: one per small boss)
Every small boss you beat leaves a **pet** that follows you on the map (like the pack mule) and fights at your
side against big bosses. Each pet chips in damage after every phase you win, and has one power:

| Small boss (the Cellar) | Pet | Power in a big boss fight |
|---|---|---|
| The Morning Crush (slow product list) | **Memo**, the cache sprite | blocks one chaos blow (no HP lost) |
| The Hundred-Mawed Archivist (pick the right database) | **Quill**, the index owl | strikes out one wrong option, once per phase |
| The Write Flood (writes outrun the database) | **Brick**, the shard mole | digs up 3 spare coins for the design board |

Pets are gear entries (`pet-memo`, `pet-quill`, `pet-brick`), so they save, show in the Character screen and can
be left at camp like the mule.

### 3.4 The design board (big bosses)
Five phases against one boss health bar, with your normal HP:
1. **Requirements** (`multi`): pick the questions worth asking before you design.
2. **Estimates** (slider, assumed): drag a powers-of-ten slider to the right order of magnitude for traffic and
   storage, from given facts. Exact = full hit, one order off = half, further = you take a hit.
3. **Build**: click components from a palette onto the board. Each costs coins; the budget is fixed (12 for the
   Link Reaper, +3 with Brick). The board draws the architecture as you build (edge → app → data → async). You
   need an app tier and a primary store.
4. **Chaos**: the boss attacks with real failure events. Each event has survival rules ("any of: cache, CDN").
   Survived = the boss takes damage and the game names the component that saved you. Not survived = an
   emergency patch: pick the right fix of three. Right = half damage and the fix is added; wrong = full damage.
   Some events are knowledge strikes that always ask for the fix (cache stampede). Then the upkeep audit.
5. **Trade-offs** (`multi`): name the trade-offs your design accepts. The final blow.

The boss falls if its bar reaches zero while you live. Bar not empty at the end: it withdraws (try again).
You die: the normal death rules (embers drop at the fog gate).

### 3.5 The car (assumed tiers)
The land's big boss gives the path's steed: a car you ride with H, like the horse. It improves with every big
boss you beat on this path:

| Big bosses beaten | Car | Speed |
|---|---|---|
| 1 (the Link Reaper) | **Rattletrap**, a 1920s jalopy, puffs smoke | like the steed (×1.8) |
| 2 | **Brass Roadster**, open top | ×2.1 |
| 3 | **Streamliner**, chrome and fins | ×2.4 |

Milestone 1 can only earn the Rattletrap; the other two are drawn and wired so later lands just work.

## 4. Milestone 1: the Cellar (built now)

- 9 creatures: SQL, indexes, transactions, replication and read replicas, sharding and partitioning,
  key-value stores, document and wide-column stores, search engines, caching. 8+ questions each, mixed formats.
- 3 small bosses (decision duels) with 3 rounds each, from the PRD table: the slow product list, choosing the
  database for orders / feed / sessions, writes outrunning the database.
- 1 big boss: **the Link Reaper**, a URL shortener on the design board. Chaos: an app server dies, a viral link
  (hot key), two servers hand out the same short code, the primary database dies, every click writes a row,
  the cache restarts at peak (stampede). Reward: the Rattletrap.
- Path card in the path picker (experimental badge), own ranks, gear names, campfire texts, leaderboard path.
- Answers for duels and the board are exported as private data (`server/content/private`), like other answers.

## 5. Later (not in milestone 1)
- The other five lands and the other two big bosses (the Notification Hydra, the File Titan).
- The Codex screen: topic cards and post-mortem cards to review outside fights (the PRD's cheat sheet). For now
  each camp's study list is the topic card, and each fight ends with its post-mortem lines.
- Pre-mortem, failure-mode enemies, scale-up stage, co-op on duels and boards (duels and boards are solo for now;
  camps can be shared, the server uses their choice questions).
- Shrines, wanderers and chest tips of its own (the path borrows the Python path's for now).
- Hidden places of its own. Until then its lands have no way down and no shimmering trees (the Eternal City belongs
  to the Python path only).
