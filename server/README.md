# server/

This is where the FastAPI backend will live (phase 2): FastAPI, SQLAlchemy 2, Alembic and Supabase auth.

- `docs/API.md` describes the endpoints it implements.
- `docs/STATE.md` lists which state it owns.
- `client/src/game/rules.ts` and its tests (`rules.test.ts`) are the spec for the Python port.
- It reads answers and hidden tests from `content/private/`.
