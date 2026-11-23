# Hearthwood: the cosy forest game

Hearthwood is a second game inside the Pythonborne engine. Pythonborne is dark, hard and souls-like.
Hearthwood is a gentle fairy-tale forest, inspired by picture books (a bear, a badger and a stoat
under one big oak). Players pick one or the other on the first screen; each keeps its own save.

Internally Hearthwood is a path with id `forest`, so it reuses saves, battles, co-op, the
leaderboard, shrines, phantoms and the daily ember. What is different is the look, the feel and
the rules listed below.

## What it teaches

The path to a well-rounded software engineer, with the mix Stan asked for. The full skills matrix
(what to know, junior vs mid-level, and which camp teaches it) is in `docs/hearthwood-matrix.md`
and in game as the **Skills Map** (menu).

| Area | Share | Where |
|---|---|---|
| Python | ≈17% | Thimblewick Hollow: 3 camps, forge, boss |
| Go, and ideas every language shares | ≈5% | Thimblewick Hollow: 1 camp |
| React | ≈10% | Lanternmeadow: 2 camps |
| Angular | ≈10% | Lanternmeadow: 2 camps |
| Testing and Playwright | ≈3% Playwright + testing basics | Lanternmeadow: 1 camp |
| Databases and infrastructure (SQL, Postgres, MySQL, Redis, MongoDB, RabbitMQ, Kafka) | ≈20% | Rootcellar Deeps: 4 camps |
| Software engineering and design (git, review, HTTP, system design) | ≈10% | 1 camp in the Hollow, 1 in the Deeps |
| DevOps and Kubernetes | ≈15% | Windwhistle Heights: 3 camps |
| How LLMs work | ≈5% | Windwhistle Heights: 1 camp |
| AI coding tools (Claude Code, Codex) | ≈5% | Windwhistle Heights: 1 camp |
| Life and craft (rest, kindness, learning, security habits) | bonus | the four hidden glades and the Hearth Wisdom tips |

Questions were checked against what 2026 interview guides ask most (see the matrix doc for sources).

## The four realms

| Realm | Id | Look | Camps | Field boss | Grump to befriend |
|---|---|---|---|---|---|
| Thimblewick Hollow | `hw-hollow` | village of burrows under a great oak | Python basics; functions, dicts, errors; Pythonic habits and tools; Go and general computer science; git and teamwork | Thistlewick, the hedgehog tangled in every branch | Bramwell, the grumpy badger |
| Lanternmeadow | `hw-meadow` | summer meadow, firefly market | React basics; React effects and data; Angular basics; Angular signals and RxJS; testing and Playwright | Flicker, the firefly who only sometimes glows | Madame Lumina, the lantern moth |
| Rootcellar Deeps | `hw-roots` | warm tunnels, glowing mushrooms | SQL; Postgres and MySQL; Redis, caches, NoSQL; RabbitMQ and Kafka; designing systems | Old Croak, the queue toad | Grandmother Morel, the mushroom who remembers |
| Windwhistle Heights | `hw-heights` | windmills, kites, clouds | Docker and CI/CD; Kubernetes; observability and cloud; how LLMs work; AI coding tools | Professor Hoot, the owl | Captain Nimbus, the heron |

Each realm has one forge (Python, or JavaScript in Lanternmeadow), two shrines, one wanderer, a
herald by the hearth and a hidden glade.

## Gentler rules (decided as a starting point; see "Decide" in the hand-off)

- Wrong answers land at 60% (`ui/battle.ts`, `cosy()`).
- Running out of HP is "a little nap": you wake at the hearth and keep your embers (`rules.ts die`).
- No poison lakes, no brutal sets, no write-it-yourself questions. Hidden glades ask 8 + 4 questions instead of 12 + 6.
- Wanderers are never lost: nobody in Hearthwood comes to harm. The sword passes neighbours and animals by (they hop aside).
- Chopping a tree leaves a stump with a neat stack of firewood beside it (forest stump tile in `art/sprites.ts`, a little log-stacking animation in `World.breakTile`).
- Banners say "Befriended" / "A new friend" / "A little nap" instead of "Felled" / "Flame extinguished" (`ui/overlay.ts`).
- Helping instead of fighting: every quiz is a help session with a little job on the stage, a task meter, energy leaves, slips, stars and burrow gifts. Words and per-neighbour jobs: `content/forest/helping.ts`. Spec: `docs/implementation-specs/003-hearthwood-helping.md`. Player-facing summary: README, "Helping instead of fighting" and "The Burrow".

## Look and feel

- Storybook UI skin `body.path-forest` (cream paper, ink brown, leaf green, rounded corners, Patrick Hand + Nunito).
- Unexplored map is soft cream mist instead of dark fog. Four pastel tile palettes (biomes 23-26) and four daylight battle scenes.
- Heroes are animals (fox, rabbit, stoat, badger, bear cub, hedgehog, mouse), drawn in `art/critters.ts`; picked at the start, changeable in the Character screen. The wardrobe becomes animal + scarf colour.
- Camps are small forest creatures from the CC0 monster sheets (`Quest.critter`). Bosses and glade spirits are drawn in `art/bosses-forest.ts`. The flying mount is Goosey the wild goose.
- The boot screen and page title switch to Hearthwood for forest saves.

## Shrines (`minigames/games-forest.ts`)

Acorn Gathering, Toadstool Pairs (memory pairs of concepts), Firefly Jars, Petal Drift, Pantry Shelves
(sort data into a SQL table, a Redis cache or a queue), Glowworm Tunnels (snake), Kite Day, Crate Stacking.

## Chests (`content/forest/tips.ts`)

The Engineer's Pocketbook (short engineering notes) and Hearth Wisdom (true, well-established tips on
looking after yourself: walks, sleep, eyes, breaks, asking for help).
