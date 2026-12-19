# Daily goal tracker: tech stack

This file says which tools to use. `docs/requirements.md` says what to build. If the two disagree, `requirements.md` wins.

## Platform

| Part | Choice | Requirement |
| --- | --- | --- |
| Language | TypeScript in strict mode, everywhere | TEC-01 |
| Workspace | One repository, pnpm workspace | TEC-01, TEC-10 |
| Web app and API | Next.js with the App Router, in `apps/web` | TEC-01 |
| Reminder service | Plain Node process, always on, in `apps/worker` | TEC-01, TEC-05 |
| Database | Postgres with the `pgcrypto` extension | TEC-02, QLT-12 |
| Phone | Installable web app, tested in Chrome on Android | NTF-05 |
| Hosting | Railway, with separate staging and production | TEC-12 |

Use the current stable version of each tool. Pin exact versions in the lockfile.

## Libraries

| Need | Library | Where it is used |
| --- | --- | --- |
| Database access and migrations | Drizzle | `packages/db` only |
| Goal format checks, types and JSON Schema | Zod | `packages/goal-format` |
| Dates and time zones | Luxon | `packages/core` |
| Sending notifications | `web-push` | `packages/notifications` |
| Password check | `bcryptjs` | `apps/web` |
| Styling | Tailwind CSS | `apps/web` |
| Claude connection, release 3 only | Official MCP TypeScript SDK | `packages/connector` |
| Unit tests | Vitest | All packages |
| Property tests for status rules | fast-check | `packages/core` |
| Browser tests at phone size | Playwright | `apps/web` |

## How to build the sensitive parts

- **Status and scoring.** Pure functions in `packages/core`. Scores and dates are passed in. Nothing in there reads the clock, the network or the database.
- **Fractions.** Compare scores using whole numbers, not decimals. For example, test `3 * good >= 2 * due` so that 2 of 3 counts as a good day (STA-03).
- **Current time.** Date functions take "now" and the time zone as arguments, so tests can set any moment.
- **Sign-in.** Use a signed, HTTP-only, secure cookie. It carries a fingerprint of the current password hash, and each request compares the two. Changing the hash in the database therefore signs out every device (QLT-12).
- **Wrong passwords.** Count them in memory in the single web instance. Behind Railway, take the visitor's address from the forwarded header (QLT-13).
- **Notification buttons.** The service worker sends the answer using the same sign-in cookie, from release 2.
- **Service worker.** Write it by hand. In release 1 it only needs to receive messages and open the right page.

## Do not add

- Redis, a job queue or a message broker
- A separate API server
- An authentication service or user accounts
- Any AI SDK or AI API call from the app
- A state management library, unless a plan explains why React alone is not enough

Adding any library not listed here needs a one-line reason in the plan.

## Backups

None. The owner skipped QLT-06, so no backup tool or storage is set up. Do not add one without asking.

## Environment variables

| Name | Used by | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | web, worker | Postgres connection |
| `SESSION_SECRET` | web | Signs the sign-in cookie |
| `VAPID_PUBLIC_KEY` | web, worker | Identifies the app to the push service |
| `VAPID_PRIVATE_KEY` | worker, and web for the test message | Signs notifications |
| `VAPID_SUBJECT` | worker, and web for the test message | Contact address required by Web Push |
| `APP_URL` | worker | Builds the links inside notifications |
| `TEST_DATABASE_URL` | database tests only | A Postgres server where tests create and drop a temporary database. Defaults to `postgres://127.0.0.1:5432/postgres` |
| `ALLOW_TEST_CLOCK` | web, in test runs only | Lets tests set the current moment with a request header. Never set on Railway |

Keep real values out of the repository. Commit a `.env.example` with names only.

## Local development

- Run Postgres in Docker (`docker-compose.yml`), or use a local Postgres 15 or later such as Homebrew's, separate from the Railway databases. Database tests create and drop their own temporary database on the server named by `TEST_DATABASE_URL`, and never touch other databases.
- Web Push works on `localhost` in desktop Chrome. Testing on the phone needs the HTTPS staging address.
- These commands must work from the repository root: `pnpm dev`, `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm db:migrate`.
