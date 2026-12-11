# Pythonborne: project brief for a new AI session

Read this first, then `AGENTS.md` (the rules) and `DEPLOY.md` (getting the code, deploying, dashboards). Together they replace the long original chat.
Last updated: 2026-11-24. Source of truth for anything detailed is the code and `README.md`.

## What it is

A souls-like, top-down pixel browser RPG that gamifies learning. Owner: **Stan** (Stanislav Galiant), a frontend developer (Angular + TypeScript) learning backend (Python, FastAPI, databases) towards a middle/specialist level. The game content follows his skills matrix. He learns the material elsewhere; the game tests and reinforces it.

Core loop: walk a map, fight **camps** (quizzes), temper your weapon at **forges** (write real code that runs in the browser), and fight **bosses** that are open from the start but brutal if you skip the camps (Elden Ring / Dark Souls feel). Dying drops your embers where you fell; walk back to recover them.

- **Live game:** https://pythonborne.pages.dev (Cloudflare Pages)
- **API:** https://pythonborne-api.onrender.com (Render, free plan, sleeps after 15 min idle, ~50 s wake)
- **Repo:** github.com/stsglnt/pythonborne (private). **Working branch: `main`** (the default branch; both hosts deploy from it on every push; finished work is merged here). `phase-2` was the working branch until 2026-11-27 and is no longer deployed.
- An older version was published as a claude.ai artifact. Code that talks to `claude.use(...)` is that legacy path.

## Four Pythonborne paths and the Hearthwood game (separate worlds, separate saves in one save file)

1. **The Python Path** (9 lands): Cradle of Syntax (Python Core, boss Ouroboros), Starlit Athenaeum (Deep Python, Metamora), Gilded Citadel (web services, Restorius), Thunderspire of Routes (FastAPI, Routhgar), Relational Depths (SQL/Postgres, the Deadlock Twins), Frostpeaks of the Shards (NoSQL, Shardalis), Emberworks (tooling and testing, the Flaky Colossus), Architect's Bloomwood (design, Solidra), Cloudreach Ruins (networking, cloud, security, Nimbrax). Hidden: the Eternal City under the Cradle (platformer), Pyrrhax the hidden wyrm (gives the Ashwing dragon), a hidden place per later land (see `SPOILERS.md`).
2. **The Angular Path** (8 gothic, Bloodborne-inspired lands, same mechanics): the Lamplit Ward (JavaScript), the Cathedral of Strict Types (TypeScript), the Painted Quarter (HTML/CSS), the Choir Cathedral (Angular, the biggest land), the Tidewatch Hamlet (RxJS and signals), the Fogbound Wharf (network, web security, auth, storage), the Clinic of the Last Vigil (testing and quality), the Celestial Clocktower (architecture and delivery). Has its own gear, looks, boss art, brutal sets, 16 shrines, 8 wanderers, chest tips, hidden city (the Old Ward), finale and its own leaderboard. Forges run JavaScript in a Web Worker. **No TypeScript forges and no "write it yourself" questions on this path** (decided).
3. **The Neon Path** (LLM engineering, `llm` in code, 3 districts): a rain-soaked, retro-future neon city (inspired by old neon-noir films, all names original). The Rainline (LLM fundamentals, prompting, daily use, coding with AI, the API), the Memory Vaults (context, retrieval, the LLM Wiki pattern, tools, MCP, agents, evals), the Maker's Ziggurat (transformers, training, inference, adapting models, security, production, agentic engineering). Forges are Python. Own gear, looks, boss art, brutal sets, 3 hidden places (no hidden city), 3 wanderers, 6 shrines, tips, neon UI skin, finale and leaderboard. Skills matrix: `docs/llm-path.md`.

4. **The Blueprint Path** (system design and infrastructure, `sd` in code, experimental): Ironvale, a brass-and-steam 1920s-30s city. Built so far: the Cellar (data stores, 9 camps with "pick all" and "spot the broken part" questions). Small bosses are decision duels that leave pets; the great enemy (the Link Reaper) is a design board and gives a car that improves with every later great enemy. Next lands (the Wire, the Courier, the Gateway, the Engine Room, the Watchtower) not built. Spec: `docs/implementation-specs/006-blueprint-path.md`.

5. **Hearthwood** (a separate cosy game in the same engine, `forest` in code, 4 realms): picked on the first screen next to Pythonborne. A fairy-tale forest where you walk as an animal and become a software engineer (Python, React and Angular, databases and queues, DevOps and Kubernetes, LLMs and AI tools, plus life tips). Gentler rules, storybook UI, own shrines, wanderers, glades, gear, leaderboard. Design: `docs/hearthwood.md`; skills matrix: `docs/hearthwood-matrix.md`.

## Main systems (details in README.md)

Echoes (other players' recorded walks replayed as faint ghosts), camps (8 questions, 6 hits to clear, wrong = -30 HP), mastery, bosses with phase II hard questions, hidden difficulty scaling (`client/src/game/difficulty.ts`), write-it-yourself questions (Pyodide Python, SQLite, command matching), phantoms (spaced repetition of missed questions, Leitner 1/3/7 days), embers and levels (Vigor / Strength), flasks, items, Skip Flasks, gear earned from bosses, charms (from wanderer NPC quests) and amulets (risk-for-reward), shrines (arcade mini-games with medals), chests and tips (Tome), hidden groves, map fog with steles and keepers, poison-lake camps, Proving Tower (endless survival), Coliseum hub, Duel Pit (vs bots or leaderboard ghosts), daily ember omen, ranks, finale, character screen with wardrobe (Ninja Adventure CC0 sprites), observer mode and one-shot button for admins.

## Architecture

```
client/   Vite + Phaser 3 + TypeScript. Builds to dist/index.html + hashed dist/assets/*.js (Phaser and Supabase in their own files; lazy parts in src/lazy.ts).
  src/content/      all questions and content (authoring source). python-core/, angular/, llm/, one file per land.
                    paths/<path>.ts bundles one path (loaded on demand by loadPath() in index.ts); manifest.ts (generated) lists every path's lands
  src/game/         state.ts (SaveState, formulas, persistence), rules.ts (all progress/economy rules),
                    service.ts (GameService seam: LocalGameService today), difficulty.ts, gear.ts, look.ts
  src/world/        World.ts (main Phaser scene, big file), map.ts (procedural maps), fauna.ts
  src/ui/           DOM overlays: battle.ts, campfire.ts, arena.ts, duel.ts, coliseum.ts, cinematic.ts, jsrun.ts
  src/minigames/    shrine games (core.ts runner; games-a/b/c.ts Python, games-ng.ts Angular)
  src/city/         Eternal City / Old Ward platformer; src/secrets/ trials for hidden places
  src/coop/         co-op client (WebSocket) and layer; src/platform.ts picks local vs api mode
  src/tracker/      Study Quest page (/tracker, built by vite.tracker.config.ts; no Phaser, no game code)
  src/art/          procedural pixel art, boss drawings, embedded CC0 sprite sheets
  scripts/          check-content.ts (validates and RUNS every solution/brutal snippet), export-content.ts
server/   FastAPI + SQLAlchemy 2 (async) + Alembic + Supabase auth (JWT verified via JWKS, ES256)
  app/routers/      me.py (/v1/me, /v1/me/save), leaderboard.py, coop.py (/ws WebSocket, /v1/me/coop/claim)
  app/coop/         hub.py, encounter.py (server-authoritative co-op fights), store.py, config.py (balance numbers)
  content/public/   questions WITHOUT answers (generated by `npm run export`)
  content/private/  answers, solutions, hidden tests (server only; generated, leak-checked)
  tests/            pytest (API, co-op, co-op WebSocket)
docs/     API.md (contract), STATE.md (who owns which SaveState field), implementation-specs/ (versioned build specs), INFRASTRUCTURE.md
```

Hosting: GitHub push to `main` → Cloudflare Pages builds `client/` (Node 22, bakes in `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) and Render builds `server/` (Python 3.12, `alembic upgrade head`, then uvicorn). Supabase project (Frankfurt) holds Postgres (via the session pooler) and Google sign-in. Postgres has RLS on with no policies, so only the server can touch tables, except `tracker_progress` (the Study Quest page writes a user's own rows through Supabase; see `docs/tracker.md`). Render env: `DATABASE_URL`, `SUPABASE_URL`, `CORS_ORIGINS`, `PYTHON_VERSION`, `ADMIN_EMAILS`, `CRON_SECRET`, `VAPID_PRIVATE_KEY`. Stan set the accounts up himself; secrets are never pasted into chat.

## Deploy

Pushing to `main` deploys both the game and the API. Full steps, dashboards, env vars, checks and troubleshooting: `DEPLOY.md`.

## Run and check

```bash
cd client && npm ci
npm run dev          # http://localhost:5173 (local mode, no server needed)
npm run typecheck    # or: npx tsc --noEmit -p .
npm run test         # vitest rule tests
npm run check        # content validator; needs python3, executes solutions and brutal snippets
npm run export       # regenerates server/content/public + private, runs a leak check
npm run build        # dist/index.html

cd server && pip install -r requirements-dev.txt
python -m pytest -q  # uses SQLite (aiosqlite) by default
uvicorn app.main:app --reload   # local API; DEV_AUTH=1 allows dev tokens on the co-op socket (never in prod)
```

## Roadmap and status (as of 2026-11-22)

| Phase | What | Status |
|---|---|---|
| 1 | client/server/content layout, GameService seam, rule tests, API contract | done |
| 2 | FastAPI backend, Google sign-in, cloud save, leaderboard via API, deploy | done, live |
| Co-op | phantom summoning (spec phases 1-8): hub, flames, Lock-in encounters, split info, elimination charges, boss rotation, revive, code quests, chat with mute/report, online list, session summary | built and deployed; polish and real two-player testing ongoing |
| Angular path | full second world with all extras | done (latest commits) |
| Question review | all Python-path questions reviewed by AI and merged | done |
| Bug review | co-op, battle, shrine, phone and Safari fixes (branch `bug-review-2026-11-22`) | merged |
| Neon Path | third world: LLM engineering in three neon districts (`content/llm/`, `docs/llm-path.md`) | done |
| Hearthwood | second, cosy game: 4 forest realms, animal heroes, gentler rules, Skills Map (`content/forest/`, `docs/hearthwood.md`) | done |
| Echoes | other players' recorded walks drift past as faint ghosts; a ghost runs beside you in the hidden cities (`world/echoes.ts`, `/v1/echoes`). Only real players' echoes, never invented ones (spec 002) | done |
| Hearthwood helping | no fighting in Hearthwood: help sessions with task scenes, energy, slips, stars, the Burrow, cosy encounters and co-op words (spec 003) | done |
| Hidden ways and admin (spec 004) | trials lead to the next land only (no spirit fights, no saving, treasure at the end), Rootway = quick travel between walked lands, echoes never repeat, why-prompt uses wrong reasons written per question (`why` field, being filled in), owner-only admin panel (players and last sign-in) | done |
| Study Quest tracker (spec 005) | separate study page at `/tracker` (topics, mark studied, quizzes, retention), progress per user in Supabase with RLS, button in the game for everyone and daily review reminders by web push (`docs/tracker.md`) | live; 677 questions |
| Blueprint Path (spec 006) | system design path: the Cellar with multi/spot questions, decision duels with pets, the Link Reaper design board and the car (`content/sd/`, `ui/designfight.ts`) | first land live; other five lands not built |
| Installable app (PWA) | manifest, pixel-art icons, network-first service worker (`client/public/`); install from the browser or Add to Home Screen | done |
| **3** | **rules move to the server: port `rules.ts` to Python with mirrored pytest, `POST /claims`, `POST /fights` + server-checked answers, `RemoteGameService`, optional "import my local save"** | **next big step, not started** |
| 4 | production polish: rate limits, GitHub Actions running tests before deploy, optional Sentry, publish the Google consent screen (Stan does that click) | later |

Open items noted along the way:
- `ADMIN_EMAILS` on Render: Stan needs to confirm the admin Google account (likely stsglnt@gmail.com) before it is set.
- README's "Co-op (in progress)" section is out of date; `docs/implementation-specs/001-coop-phantom-summoning.md` section 3.0.2 has the real decisions.
- STATE.md note 2 lists fields still written outside `game` (World writes `best`, `attempts`, medals, etc.). Moving them into `rules.ts` is the first step of phase 3.
- Live duels against online players are not built (only bots and ghosts).

## Co-op design (decided, don't redesign)

Elden Ring-style phantom summoning. Two key items dropped by Iterath, the Wandering Interpreter (the Cradle's first camp; Angular path has its own equivalents): the **Pyre of `__init__`** (plant a flame so others can summon you) and the **Mirror of the REPL** (see flames and summon). No invite links. Online list with "Call here" (opt-in Online, 30 s accept card). One phantom per area; phantom goes home after the boss, on death, or when the host leaves the area. Must have reached the land to be summoned there. Every quiz fight in the land is shared except the daily Omen and the Proving Tower. Host-only triggers. Generous timers: co-op never shortens a clock, debate is at least 30 s, questions 60 s (90 s with code). Host gets full progress; phantom earns embers (stored server-side, claimed on return). Free text with strangers off by default (both must opt in); presets always on. One leaderboard plus a "pair programming" badge. Balance numbers live in `server/app/coop/config.py`.
