# DEPLOY.md: connecting, deploying and operating Pythonborne

How a new AI session (or Stan) gets the code, ships a change and checks it went live.
See `docs/INFRASTRUCTURE.md` for the "why", with diagrams. Read `AGENTS.md` first for the rules.

## 1. Services at a glance

| Service | What it does for us | Name / address | Dashboard |
|---|---|---|---|
| GitHub | source code | `stsglnt/pythonborne` (private), working branch **`main`** (GitHub's default branch) | https://github.com/stsglnt/pythonborne |
| Cloudflare Pages | serves the game (`client/dist/index.html` and its scripts in `dist/assets/`, plus `manifest.webmanifest`, `sw.js`, `icons/` and the `_headers` cache rules from `client/public/`) | project `pythonborne` → https://pythonborne.pages.dev | https://dash.cloudflare.com → Workers & Pages |
| Render | runs the FastAPI server | web service `pythonborne-api` (free plan, Frankfurt) → https://pythonborne-api.onrender.com | https://dashboard.render.com |
| Supabase | Postgres database + Google sign-in | project `zlrtvhfbeuoskwksoqks` (Frankfurt) → https://zlrtvhfbeuoskwksoqks.supabase.co | https://supabase.com/dashboard/project/zlrtvhfbeuoskwksoqks |
| Google Cloud | only the OAuth client behind "Sign in with Google" | Google Auth Platform → Clients | https://console.cloud.google.com |

All accounts belong to Stan (Google account stsglnt@gmail.com). The AI never creates accounts and never sees passwords.

## 2. Getting the code

**Local folder (Stan's Mac):** `~/MyProjects/pythonborne` is a git checkout of `main` with `origin` = `https://github.com/stsglnt/pythonborne.git`. Stan's own GitHub login on the Mac is used for `git pull` / `git push`.

**AI session in Claude (cloud workspace):**
1. Attach the repo to the session (Claude's `add_repo` tool with owner `stsglnt`, repo `pythonborne`, access **push**). Don't pre-check it with curl; it's private and will look like a 404.
2. Clone exactly as the tool says (into `/home/claude/pythonborne`), on `main`. For full history: `git fetch --depth=200 origin main`.
3. Set the author once: `git config user.name "Stanislav Galiant"` and `git config user.email "stsglnt@users.noreply.github.com"`.
4. Install: `cd client && npm ci`; `cd server && pip install -r requirements-dev.txt --break-system-packages`.

**AI session working on the Mac folder:** if the Claude desktop app has `~/MyProjects/pythonborne` connected, edit there and let Stan push, or work in a cloud clone and push from it. Keep the two in step: after pushing from the cloud, Stan runs `git pull` locally (or the AI does, if it has a shell on the Mac).

## 3. Deploying = pushing to `main`

There is no manual deploy step. A push to `main` triggers both hosts through their GitHub Apps (webhooks):

| Host | Root dir | Build command | Start / output | Env vars |
|---|---|---|---|---|
| Cloudflare Pages | `client/` | `npm ci && npm run build` (builds the game, then the Study Quest page into `dist/tracker/index.html`, served at `/tracker`) | publishes `dist/` | `NODE_VERSION=22`, `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (baked in at build time) |
| Render | `server/` | `pip install -r requirements.txt` | `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT` | `PYTHON_VERSION=3.12.8`, `DATABASE_URL`, `SUPABASE_URL`, `CORS_ORIGINS`, `ADMIN_EMAILS`, `CRON_SECRET`, `VAPID_PRIVATE_KEY` (Study Quest reminders) (read at startup) |

Steps:
1. Run every check in `AGENTS.md` ("Before every commit"). All must pass.
2. Commit with a plain message (no AI attribution lines, ever).
3. Push: `git push origin main` (from a shallow cloud clone use `git -c push.negotiate=true push origin main`).
4. Verify (section 4). Cloudflare is usually live in 1–2 minutes; Render takes 2–5 minutes.

Don't push half-done work: every push changes the live game for all players. For risky work use a feature branch and merge into `main` when ready. Pushes to other branches get Cloudflare preview deployments only; Render deploys `main` only. GitHub scheduled workflows (the Study reminders job) also run only from `main`, the default branch.

## 4. Checking a deploy

```bash
curl -s https://pythonborne-api.onrender.com/health          # {"ok": true}  (first call may take ~50 s: free plan wakes up)
curl -s https://pythonborne-api.onrender.com/v1/leaderboard | head -c 300   # public, no token needed
curl -s https://pythonborne.pages.dev | grep -o "<title>[^<]*"               # the new build is served
```

Then open https://pythonborne.pages.dev in a browser, start or continue a game, and check the console for errors. Sign-in needs Stan's Google account, so a full signed-in test is his (or done in the Claude desktop app's built-in browser, where he is already signed in).

If the cloud workspace can't reach these sites (network allowlist), say so and check through the browser instead. Don't try workarounds.

**Build logs:** Cloudflare → Workers & Pages → pythonborne → Deployments → the latest one. Render → pythonborne-api → Events / Logs.

## 5. Dashboards: how the AI gets in

The AI uses the dashboards through a browser that Stan is signed into: preferably the **built-in browser of the Claude desktop app** (Stan's sessions there persist), or Claude in Chrome. Rules:
- Stan signs in himself. The AI never types passwords or one-time codes.
- **Secrets are typed by Stan, not pasted into chat:** the database password / `DATABASE_URL`, the Google client secret, any service key. The Supabase project URL and the publishable (anon) key are public and fine to use.
- Ask before saving any change to environment variables, build settings, auth settings or OAuth clients, and say exactly what will change.

Where things live:

| To change | Go to |
|---|---|
| Frontend env vars / deploy branch / rollback | Cloudflare → Workers & Pages → pythonborne → Settings (Variables, Builds) / Deployments → "Rollback" on an older one. Changing a `VITE_` var needs a new build (Retry deployment or push). |
| API env vars / deploy branch / restart / rollback | Render → pythonborne-api → Environment / Settings → Build & Deploy / Manual Deploy / Events → "Rollback". Env changes restart the service. |
| Who can sign in, redirect URLs | Supabase → Authentication → URL Configuration (Site URL `https://pythonborne.pages.dev`; redirect URLs include the live site, `https://pythonborne.pages.dev/tracker/`, `http://localhost:5173` and `http://localhost:5173/tracker/`; for Languageborne, `https://languageborne.pages.dev/**` and `http://localhost:5174/**`) |
| Google provider (client ID/secret) | Supabase → Authentication → Sign In / Providers → Google |
| Google OAuth client, consent screen | Google Cloud → Google Auth Platform (Clients, Audience). The authorized redirect URI is `https://zlrtvhfbeuoskwksoqks.supabase.co/auth/v1/callback`. The consent screen is **published**: anyone with a Google account can sign in, in both games (confirmed by Stan, 2026-12-22). |
| Data API (used only by the Study Quest page) | Supabase → Integrations → Data API: enabled, exposed schemas = `study` only (not `public`). |
| Database tables / data | Supabase → Table Editor or SQL Editor (read freely; ask before writing). Schema changes go through Alembic, never by hand. |
| Study Quest reminders | Render env `CRON_SECRET` + `VAPID_PRIVATE_KEY`; GitHub → repo Settings → Secrets and variables → Actions → `CRON_SECRET` (same value). The hourly job is GitHub → Actions → "Study reminders" (can be run by hand there). See `docs/tracker.md`. |
| Admin accounts | Render env `ADMIN_EMAILS` (comma-separated) for observer mode and the one-shot button. Not set yet: confirm the address with Stan first. |
| Admin panel (players, last sign-in) | Only for `OWNER_EMAIL` (optional Render env; defaults to `stsglnt@gmail.com` in `server/app/config.py`), signed in with Google. Nothing to set. |

## 6. Database changes

1. Change `server/app/models.py`.
2. Add a new migration in `server/alembic/versions/` (next number, e.g. `0003_<name>.py`; `alembic revision -m "..."` from `server/`, then write the upgrade/downgrade by hand or with `--autogenerate` against a local DB).
3. Test locally (SQLite by default: `python -m pytest -q`), then push. Render runs `alembic upgrade head` on start.
4. Never edit or delete a migration that has already been deployed. Postgres runs with Row Level Security on and no policies; keep it that way (only the server, connecting as owner, touches tables). **One exception:** `study.tracker_progress` (migrations 0006, 0007) has RLS policies so the Study Quest page can read and write a signed-in user's own rows straight through Supabase (`docs/tracker.md`). Don't add policies to any other table.

The server reaches Postgres through Supabase's **session pooler** (`aws-1-eu-central-1.pooler.supabase.com:5432`), not the direct address.

## 7. Running everything locally

```bash
# game only, no server (local mode, saves in localStorage)
cd client && npm run dev                      # http://localhost:5173

# game + local API
cd server && uvicorn app.main:app --reload    # http://localhost:8000, SQLite dev.db, DEV_AUTH=1 for co-op dev tokens
cd client && VITE_API_URL=http://localhost:8000 VITE_SUPABASE_URL=https://zlrtvhfbeuoskwksoqks.supabase.co VITE_SUPABASE_ANON_KEY=<publishable key from Supabase → Settings → API> npm run dev
```

For local Postgres instead of SQLite, set `DATABASE_URL` in `server/.env` (never commit `.env`). `CORS_ORIGINS` defaults to `http://localhost:5173`.

## 8. When something breaks

| Symptom | Likely cause / fix |
|---|---|
| Game loads, every API call fails after ~1 min | Render was asleep (free plan). Wait and retry. |
| CORS error in the console | `CORS_ORIGINS` on Render lacks the origin (e.g. a Cloudflare preview URL). |
| Sign-in returns to the wrong place or errors | Supabase URL Configuration redirect URLs, or the Google client's redirect URI. |
| "Access blocked" on Google sign-in | The consent screen is public, so this shouldn't happen. Check that it is still published (Google Auth Platform → Audience) and that the authorized redirect URI is right. |
| Render deploy fails at start | Read Render logs: usually a migration error or a missing env var. Roll back in Render, fix, push again. |
| Cloudflare build fails | Read the build log; reproduce with `cd client && npm ci && npm run build` locally. |
| New `VITE_` value not picked up | It's baked in at build time: redeploy on Cloudflare. |

## 9. Still to do (phase 4)

GitHub Actions to run the tests before deploy, rate limits on answer endpoints, and optional Sentry. Update this file when any of these land.
