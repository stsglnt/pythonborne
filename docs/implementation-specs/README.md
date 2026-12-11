# Implementation specs

Build specs: what we planned to build and how. They are numbered in the order they were written, and the
number never changes. Docs that describe how the game works today (API, STATE, INFRASTRUCTURE, the skills
matrices, Hearthwood's design) stay in `docs/`.

Rules:
- New spec: next free number, `NNN-short-name.md`, with a `Status:` line at the top.
- When a spec is built, set its status to **done** (with the date) here and in the file. Don't delete specs.
- Status values: **draft** (for Stan's review), **building**, **done**, **dropped**.

| # | Spec | Status | Notes |
|---|---|---|---|
| 001 | [Co-op: phantom summoning](001-coop-phantom-summoning.md) | done (phases 1-8, 2026-11) | sections 3.0.1 / 3.0.2 hold the decided rules |
| 002 | [Fix: no invented echoes](002-fix-no-invented-echoes.md) | done (2026-11-23) | |
| 003 | [Hearthwood: helping instead of fighting](003-hearthwood-helping.md) | done (2026-11-23) | "As built" at the end lists where the build differs |
| 004 | [Hidden ways lead on, echoes, why-prompt, admin panel](004-hidden-ways-echoes-admin.md) | done (2026-11-24) | every choice question has its own `why` wrong reasons (2413/2413) |
| 005 | [Study Quest tracker at /tracker](005-study-quest-tracker.md) | done (2026-11-27) | 677 questions (20+ per topic); reminders need the GitHub workflow file pushed |
| 006 | [The Blueprint Path: system design and infrastructure](006-blueprint-path.md) | milestone 1 done | the Cellar is live; decision duels, design board, pets, the car |
