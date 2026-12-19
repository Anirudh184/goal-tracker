# Quickstart: Release 1 – Launch

**Plan**: [plan.md](plan.md)

How to run and check release 1 once it is built. Nothing here runs today, because the workspace has no dependencies yet.

## Prerequisites

- Node 22 or later, pnpm, Docker.
- Chrome on desktop for local checks. A real Android phone and the staging address for notification checks (Web Push to a phone needs HTTPS).

## Local

1. `pnpm install`
2. Copy `.env.example` to `.env` and fill the names: `DATABASE_URL` (the local Docker Postgres), `SESSION_SECRET`, the three `VAPID_*` values, `APP_URL`.
3. Start Postgres in Docker, separate from the Railway databases.
4. `pnpm db:migrate`
5. Set a password, 12 to 72 characters:
   ```sql
   CREATE EXTENSION IF NOT EXISTS pgcrypto;
   UPDATE users SET password_hash = crypt('your new password', gen_salt('bf', 12));
   ```
6. `pnpm dev`, then open the web address it prints.

## Checks

| Command | What it proves |
| --- | --- |
| `pnpm test` | All unit, property and database tests, including every status test vector |
| `pnpm typecheck` | Strict TypeScript in every package |
| `pnpm lint` | Lint rules, including no raw HTML rendering |
| `pnpm --filter @goal-tracker/web e2e` | Page specs at phone size, on their own `goaltracker_test_e2e` database, recreated each run. Run with `ALLOW_TEST_CLOCK=true`, which the Playwright config sets for its own web server. Each scenario sets its moment with the `x-test-now` header |
| `pnpm db:migrate` | Migrations apply to an empty database |

## Walkthrough

1. Open the app with no password set: it shows "No password set" only.
2. Set the password, sign in.
3. Add a goal at `/goals/new` by pasting the example JSON from `docs/requirements.md`. Check the preview, then save. The row shows "Day 1 of 91" when added on 18 December 2026.
4. Open `/check-in`, answer a goal, and check the result line and the dashboard row.
5. On the staging address, finish `/setup` on the phone and press "Send test message".
6. At the evening time the reminder arrives once. Answer all goals and check that no reminder arrives the next evening for them.

## Release checklist

The release is done when every release 1 acceptance scenario in `docs/requirements.md` passes, the status and property tests pass, and the Lighthouse mobile run on staging shows the dashboard and check-in content within 2.5 seconds (QLT-04).
