# How Pythonborne is hosted

There are five services, and each does one job:

| Service | Analogy | What it hosts for us | Address |
|---|---|---|---|
| **GitHub** | recipe book | the source code and its history | github.com/stsglnt/pythonborne |
| **Cloudflare Pages** | shop window | the game files (`client/dist/index.html`) | https://pythonborne.pages.dev |
| **Render** | kitchen | the Python API server (FastAPI) | https://pythonborne-api.onrender.com |
| **Supabase** | storeroom + doorman | the Postgres database, and Google sign-in | https://zlrtvhfbeuoskwksoqks.supabase.co |
| **Google Cloud** | ID card office | only the OAuth client that lets "Sign in with Google" work | console.cloud.google.com |

---

## 1. The big picture

```mermaid
flowchart LR
    Dev([You / Claude<br/>git push]) --> GH[(GitHub<br/>stsglnt/pythonborne<br/>branch main)]

    GH -- webhook: new commit --> CFB[Cloudflare build machine<br/>npm ci && npm run build]
    GH -- webhook: new commit --> RB[Render build machine<br/>pip install -r requirements.txt]

    CFB -- uploads dist/ --> CF[Cloudflare edge network<br/>serves index.html]
    RB -- starts --> API[Render web service<br/>alembic upgrade head<br/>uvicorn app.main:app]

    Player([Player's browser]) -- 1. download game --> CF
    Player -- 2. Sign in with Google --> SBA[Supabase Auth]
    SBA <-- checks identity --> G[Google OAuth]
    SBA -- 3. signed token JWT --> Player
    Player -- 4. API calls + token --> API
    API -- 5. verify token signature<br/>public keys JWKS --> SBA
    API -- 6. SQL via session pooler --> DB[(Supabase Postgres<br/>players, saves,<br/>leaderboard, events)]
```

---

## 2. How a push becomes a new version (deploy pipeline)

GitHub **tells** Render and Cloudflare about a push with a **webhook**: an automatic HTTP request to their servers, which they registered when you installed their **GitHub Apps** on the repo. You can see the apps in the repo under *Settings → GitHub Apps*.

```mermaid
sequenceDiagram
    autonumber
    participant Dev as You / Claude
    participant GH as GitHub
    participant CF as Cloudflare Pages
    participant R as Render

    Dev->>GH: git push origin main
    par Webhooks are sent within seconds
        GH-->>CF: POST "push to main, commit 569a678"
        GH-->>R: POST "push to main, commit 569a678"
    end

    Note over CF: starts a temporary Linux build container
    CF->>GH: clone commit 569a678
    CF->>CF: install Node 22 (NODE_VERSION=22)
    CF->>CF: cd client/ && npm ci (exact versions from package-lock.json)
    CF->>CF: npm run build → Vite bundles TS into dist/index.html<br/>and bakes in VITE_API_URL, VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
    CF->>CF: upload dist/ to its global network, switch the live site to it
    Note over CF: build container is thrown away

    Note over R: starts a build container
    R->>GH: clone commit 569a678
    R->>R: cd server/ && install Python 3.12.8 (PYTHON_VERSION)
    R->>R: pip install -r requirements.txt
    R->>R: start: alembic upgrade head (update DB tables)
    R->>R: start: uvicorn app.main:app --port $PORT
    R->>R: health check passes, so traffic moves to the new version
    Note over R: unlike Cloudflare, this process keeps running
```

**Who does the "building" on Cloudflare?** Cloudflare only provides the temporary machine. The actual builder is **Vite**, the same tool you run locally with `npm run build`. Its config is `client/vite.config.ts`. It writes `index.html` plus the game's scripts as hashed files in `assets/` (a new name whenever a file's content changes, so browsers can cache them for a year; see `client/public/_headers`). Phaser and Supabase are separate files, and rarely used parts load on demand (`client/src/lazy.ts`).

**Why changing a `VITE_…` variable needs a rebuild:** Vite copies those values into the JavaScript while it builds, so the built file has them written into it. For Render's variables (like `DATABASE_URL`), a restart is enough, because Python reads them when the server starts.

---

## 3. What happens when a player opens the game

```mermaid
sequenceDiagram
    autonumber
    participant B as Player's browser
    participant CF as Cloudflare Pages
    participant SB as Supabase Auth
    participant G as Google
    participant API as Render: FastAPI
    participant DB as Supabase Postgres

    B->>CF: GET https://pythonborne.pages.dev/
    CF-->>B: index.html (whole game: Phaser + code + questions)
    Note over B: game boots in the browser, shows the sign-in dialog

    B->>SB: Sign in with Google (Supabase JS, PKCE flow)
    SB->>G: redirect to Google login
    G-->>SB: "this is stsglnt@gmail.com" (via /auth/v1/callback)
    SB-->>B: redirect back to the game with a code → session + access token (JWT)

    B->>API: GET /v1/me   Authorization: Bearer <JWT>
    Note over API: free plan: if asleep, wakes up (~50 s)
    API->>SB: fetch public signing keys (JWKS, cached for 1 h)
    API->>API: verify JWT signature (ES256), audience, expiry
    API->>DB: find or create row in players
    API-->>B: { player, has_save }

    B->>API: GET /v1/me/save
    API->>DB: SELECT from saves
    API-->>B: saved state (or 404 for a new player)

    loop while playing
        B->>B: walk, fight, mini-games (all in the browser)
        B->>API: PUT /v1/me/save (every few seconds after changes)
        API->>DB: UPDATE saves (only if newer than what's stored)
    end
```

---

## 4. How Cloudflare actually serves `dist/` (no nginx box of yours)

On a classic hosting setup you rent a server and run **nginx** on it: nginx listens on port 443, reads files from a folder on that server's disk, and sends them out. **Cloudflare Pages has no server of yours at all.** Your files become part of Cloudflare's global network:

1. **Upload.** After the build, the files from `dist/` (for us just `index.html`) are uploaded to Cloudflare's storage as one **deployment** with its own ID. Older deployments stay available, so you can roll back with one click.
2. **Anycast DNS.** `pythonborne.pages.dev` resolves to an IP address that hundreds of Cloudflare data centres announce at once. A player in Warsaw lands in a nearby data centre; a player in Tokyo lands in Tokyo.
3. **Edge proxy.** In that data centre, Cloudflare's own HTTP proxy accepts the connection and terminates HTTPS. This software was originally built on **NGINX**, but Cloudflare replaced it with **Pingora**, its own proxy written in Rust. So it's not stock nginx, but it plays the same role nginx would.
4. **Asset Server Worker.** Pages is built on **Cloudflare Workers**: small programs that run in V8 isolates (the JavaScript engine from Chrome) on every Cloudflare machine. For static files, Cloudflare runs its own optimised Worker, the **Asset Server Worker**. It looks up the requested path (`/` → `index.html`) in your deployment's list of files and picks the right one.
5. **Cache.** The file usually comes from a cache in that data centre (with Tiered Cache behind it). It stays cached until your next deployment. If it isn't in the cache, Cloudflare fetches it from its storage and caches it.
6. **Response.** The browser receives the file with headers such as `Content-Type: text/html` and `Server: cloudflare`, compressed if the browser supports it.

```mermaid
flowchart TB
    subgraph Build["After each build (once)"]
        D[dist/index.html] --> S[(Cloudflare storage<br/>deployment #abc123)]
    end

    subgraph Request["Every visit (milliseconds)"]
        P([Browser in Warsaw]) -- DNS: pythonborne.pages.dev --> A{{Anycast IP<br/>nearest data centre}}
        A --> E[Edge proxy<br/>Pingora, Rust<br/>terminates HTTPS]
        E --> W[Asset Server Worker<br/>V8 isolate<br/>path → file lookup]
        W -- cached? --> C[(Data-centre cache /<br/>Tiered Cache)]
        C -- miss --> S
        C -- hit --> W
        W --> E --> P
    end
```

Compared with running nginx yourself:

| | nginx on your own server | Cloudflare Pages |
|---|---|---|
| Where files live | that server's disk | Cloudflare storage + caches in many cities |
| Who answers | one machine, one location | the data centre nearest each player |
| HTTPS certificate | you set it up (e.g. Let's Encrypt) | automatic |
| Scaling | buy a bigger server | already spread worldwide |
| Can run your Python? | yes (as a reverse proxy to it) | no, so the API lives on Render |
| Cost for us | a monthly server bill | free for static files |

---

## 5. How Render serves the API

Render **does** run a real process for you, but you never touch a machine directly:

```mermaid
flowchart LR
    B([Browser]) -- HTTPS --> RP[Render's routing layer<br/>TLS certificate, load balancing,<br/>wakes sleeping free services]
    RP -- HTTP on port $PORT 10000 --> U[uvicorn<br/>ASGI server, 1 worker]
    U --> F[FastAPI app<br/>server/app/main.py]
    F -- asyncpg, SQLAlchemy --> PG[(Supabase Postgres<br/>via session pooler<br/>aws-1-eu-central-1)]
```

- **Render's routing layer** does what nginx does in a classic setup: it holds the HTTPS certificate for `pythonborne-api.onrender.com` and forwards each request to your container on port `$PORT` (10000, as the logs show).
- **uvicorn** is the Python web server; it turns HTTP requests into calls into FastAPI.
- **Free plan:** after 15 minutes without requests, Render stops the container. The next request starts it again, which takes about 50 seconds.
- **Region:** Frankfurt, next to the database, so every query is a short hop.

---

## 6. How Supabase is used

```mermaid
flowchart TB
    subgraph SB["Supabase project zlrtvhfbeuoskwksoqks, Frankfurt"]
        AUTH[Auth service<br/>Google provider<br/>issues JWTs signed with ES256]
        JWKS[/.well-known/jwks.json<br/>public keys/]
        POOL[Session pooler<br/>Supavisor, port 5432]
        PG[(Postgres<br/>players · saves · leaderboard · events<br/>Row Level Security ON, no policies)]
        AUTH --- JWKS
        POOL --> PG
    end
    Game([Game in browser]) -- sign in --> AUTH
    API([FastAPI on Render]) -- verify tokens --> JWKS
    API -- SQL --> POOL
```

- **The pooler, not the direct address:** Render can't reach Supabase's direct database address, so the API connects through the **session pooler** (`aws-1-eu-central-1.pooler.supabase.com`).
- **Row Level Security on, with no policies:** Supabase's own public REST API, which anyone holding the publishable key could call, can't read or write our tables. Only the server, which connects as the database owner, can.
- **One exception, `tracker_progress`:** the Study Quest page (`/tracker`) reads and writes it straight through Supabase. Its policies let a signed-in player see and change only their own rows; signed-out visitors get nothing. See `docs/tracker.md`.
- **Safe in the browser:** the **publishable key** and the **project URL** are designed to be public. The **database password** exists only in Render's `DATABASE_URL`. The **Google client secret** exists only in Supabase.

---

## 7. Where each setting lives

| Setting | Where | Used by |
|---|---|---|
| `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `NODE_VERSION` | Cloudflare → Pages project → Settings → Variables | Vite at build time |
| `DATABASE_URL`, `SUPABASE_URL`, `CORS_ORIGINS`, `PYTHON_VERSION`, `ADMIN_EMAILS` | Render → pythonborne-api → Environment | FastAPI at startup |
| Site URL, Redirect URLs | Supabase → Authentication → URL Configuration | where Google sign-in may return to |
| Google client ID and secret | Supabase → Authentication → Sign In / Providers → Google | the Google login exchange |
| Authorized redirect URI (`…supabase.co/auth/v1/callback`) | Google Cloud → Google Auth Platform → Clients | Google only returns users there |
| Which branch deploys | Cloudflare: Settings → Builds; Render: Settings → Build & Deploy | currently `main` on both (since 2026-11-27) |
