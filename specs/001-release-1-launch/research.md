# Research: Release 1 – Launch

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md) | **Date**: 2026-12-18

Inputs: the Technical constraints (TEC-01 to TEC-12) and Data model in `docs/requirements.md`, and `docs/tech-stack.md`. Where those already decide something, it is recorded here without change. No NEEDS CLARIFICATION remains. Libraries beyond `docs/tech-stack.md` are listed under "Approved additions" at the end.

## Versions

Current stable versions on 2026-12-18, from the npm registry. The lockfile pins exact versions (`docs/tech-stack.md`).

| Tool | Version | Tool | Version |
| --- | --- | --- | --- |
| Node (local) | 22.15.0 | Tailwind CSS | 4.3.5 |
| pnpm | 12.30.1 | Vitest | 5.1.2 |
| TypeScript | 6.0.3 (see below) | fast-check | 5.0.1 |
| Next.js | 16.5.3 (needs Node 20.9+) | Playwright | 1.66.0 |
| React | 19.3.1 | bcryptjs | 3.0.3 (ships its own types) |
| Drizzle ORM / Kit | 0.45.4 / 0.31.11 | web-push | 4.0.0 |
| Zod | 4.6.7 | Luxon | 3.7.2 |

- The root `package.json` pins `pnpm@12.30.1`, installed with `npm install -g pnpm@12.30.1`. pnpm 12 ships as a native binary that the corepack bundled with Node 22.15 cannot run, so `corepack enable` is not used. Other typescript-eslint, ESLint and `@types` versions are the latest at install time and are pinned in `pnpm-lock.yaml`.
- **TypeScript is pinned to 6.0.3, not 7.** The task T003 check found that typescript-eslint 8.76.0 (the latest) declares support for TypeScript `>=4.8.4 <6.1.0` only, and pnpm reported an unmet peer with 7.0.2. 6.0.3 is the latest 6.x. Revisit when typescript-eslint supports 7.
- pnpm 12 refuses installs with unreviewed dependency build scripts. The only ones are esbuild's, and its binary arrives through optional platform packages, so they are denied in `pnpm-workspace.yaml` (`allowBuilds: esbuild: false`).
- `drizzle-kit` pulls in two deprecated packages (`@esbuild-kit/*`). It is a dev-only tool, so this is accepted.
- Railway's Postgres version is checked on Railway. The notifications unique rule needs Postgres 15 or later (see Decision 9).

## Decisions

### 1. Packages are compiled with `tsc`, consumed from `dist`
- **Decision**: Each package builds with `tsc` (project references) and exports its compiled `dist`. `apps/web` and `apps/worker` import the built packages. `pnpm dev` runs the package build in watch mode next to the apps.
- **Rationale**: TEC-01 makes `worker` a plain Node process, which cannot import TypeScript source from sibling packages without a runner. Compiling once serves both services and keeps `packages/core` free of framework code (Constitution III).
- **Alternatives**: a TypeScript runner for the worker (a new library, not allowed without asking); Next `transpilePackages` for web only (two ways of consuming one package).
- **Module resolution**: the packages and the worker use `module: NodeNext` with `.js` extensions in relative imports, because the worker runs the compiled output as plain Node ESM. Only `apps/web` overrides this with `moduleResolution: bundler`, as Next.js needs.
- **Build files**: each package has `tsconfig.build.json` (composite, emits to `dist`, excludes tests) and `tsconfig.json` (includes tests, no emit, used for `typecheck` and by the editor). The root `tsconfig.json` lists the build projects, so `pnpm build` is `tsc -b`. Root `test`, `typecheck` and `db:migrate` build first.
- **Tests read `dist`**: packages import each other through their built output, so `pnpm test` builds first.

### 2. The status function is pure and takes day records, not answers
- **Decision**: `packages/core` has `computeStatus(days)`. A day record holds the date, whether it is open, closed or not scheduled, due question count, good answer count, and whether every due question is answered. It returns, per day, the status, the score, the outcome and days in status. Fractions are compared with whole numbers, for example `3 * good >= 2 * due` for a good day (STA-03), never decimals.
- **Rationale**: Constitution III and `docs/tech-stack.md`. The algorithm in "Status rules" is transcribed as written, including the `goodRun = 0` on the first unanswered day.
- **Average of the last five scores**: scores are fractions of different sizes (2/4, 3/4). The mean is compared as an exact rational, with a common denominator, not as a float.
- **Alternatives**: floats with a tolerance (rejected by STA-03).

### 3. Dates and time zones: Luxon in `core`, "now" passed in
- **Decision**: All date rules (tracking start, scheduled days, open and closed days, default end date, day window for the dots, "Day N of M") are functions of `(now, timeZone, eveningTime, ...)` in `packages/core`, using Luxon. Dates are plain `YYYY-MM-DD` strings in the owner's zone. Postgres columns: `date` for calendar dates, `timestamptz` for moments (TEC-08).
- **Rationale**: Constitution III and X; every date acceptance scenario can then be tested at any moment without a clock.
- **Default end date**: 3 calendar months after the later of the start date and today, clamped to the month's last day (30 Nov 2026 gives 28 Feb 2027), as in GOAL format and the Date rule.

### 4. Goal JSON: extraction, then Zod, then rule checks
- **Decision**: `packages/goal-format` does three steps. (1) Find exactly one JSON object in pasted text, ignoring a Markdown code fence and chat text around it (GOAL-02). It scans for balanced braces and respects strings, then parses. Zero or more than one object is one error. Input over 100 KB is refused before parsing (QLT-07). (2) Zod 4 checks shapes and lengths and produces the JSON Schema file with its built-in `z.toJSONSchema` (TEC-04), so no extra library is needed. (3) Plain functions check rules Zod cannot say well: end date after start and not before today, `weekdays` within `active_days`, one minimum question without `weekdays`, no repeats, `target.start != target.goal`. All errors are collected, each with a field path and plain-word message (GOAL-03). Unknown fields are collected as warnings (GOAL-04).
- **Rationale**: Constitution X (import checks are test-first) and the "show all errors together" rule.
- **Output**: a normalised goal with defaults filled in and the minimum question marked, used by the read-only preview (GOAL-05).

### 5. Sign-in: signed cookie with a password-hash fingerprint
- **Decision**: One HTTP-only, Secure, SameSite=Lax cookie holds an expiry and a fingerprint, signed with HMAC-SHA-256 from Node's `crypto` using `SESSION_SECRET`. The fingerprint is a keyed hash of the stored password hash. Each request compares it with the current hash in the database, so changing the hash signs out every device (QLT-12). The cookie is re-issued on use, so it lasts 90 days from last use (QLT-02). Password check uses `bcryptjs`, which reads the `$2a$` hashes that `pgcrypto` writes (`gen_salt('bf', 12)`).
- **Gate**: `apps/web/proxy.ts` does the cheap check (signature and expiry) and redirects to the password page. Next.js 16 renamed `middleware.ts` to `proxy.ts`, with the exported function named `proxy` and the Node.js runtime by default (Next.js docs, `proxy.js` file convention, checked 2026-12-18). Pages and routes also call `requireSession()`, which does the database fingerprint check through `getOwner()` in `packages/db`. The proxy is never the only gate: the Next.js docs say authentication must also be checked inside each route, and the proxy matcher can silently skip a path (QLT-03).
- **Matcher**: the proxy skips `/login`, `/api/session`, `/api/health`, `_next/static`, `_next/image`, `sw.js`, `manifest.webmanifest` and icons, because they carry no data. Without a matcher the proxy runs on every request, including static files.
- **No password set**: if `users.password_hash` is empty, every request except the health check shows only "No password set" (QLT-14). There is no route that writes a password.
- **Alternatives**: a session table (more state, not needed); JWT library (new dependency).

### 6. Wrong-password limit: in memory, per address
- **Decision**: A `Map` in the single `web` instance counts wrong tries per address over 15 minutes. After five, the address is refused for 15 minutes, even with the right password (QLT-13). The address is read from the forwarded header (`docs/tech-stack.md`). A signed-in phone is never checked against the map.
- **Verify on Railway**: which entry of the forwarded header holds the real client address behind Railway's proxy. The plan assumes the first entry. A task confirms it with a real request and fixes the choice before any claim that QLT-13 is met.
- **Known limit**: the counter resets when `web` restarts. Accepted by `docs/tech-stack.md` (single instance).

### 7. Web Push through `web-push`, with a fixed tag
- **Decision**: Standard Web Push with VAPID keys, `urgency: high`, `TTL: 3600` (TEC-06). Each message has a fixed tag built from kind, date and goal (the evening reminder has no goal). The tag is sent as the push `Topic` header (so the push service replaces an undelivered copy) and as the notification `tag` set in the service worker (so the phone replaces a shown copy). A subscription answered with 404 or 410 is deleted (data model). Success and failure times are stored on the subscription for NTF-06.
- **Service worker**: hand written, as in `docs/tech-stack.md`. In release 1 it only shows the notification and, on tap, opens `/check-in?date=<date>` (CHK-06, NTF-10 first half).
- **Payload**: contains only the title text, the date and the link. Wording is chosen by `packages/notifications`.

### 8. The worker: one loop each minute, claim then send
- **Decision**: A Node process runs a loop with a one-minute timer (TEC-05). Each pass, in order: (1) close days whose evening time has passed, rebuild their `goal_days` rows, (2) create due `notifications` rows for goals due today that are not answered, (3) claim and send due rows. This order satisfies NTF-02.
- **Claim**: `UPDATE notifications SET claimed_at = now() WHERE id = ? AND (claimed_at IS NULL OR claimed_at < now() - interval '2 minutes') RETURNING ...`. Only a pass that gets a row back sends. After sending it sets `sent_at` and `result` (TEC-07). A restart at 11 PM therefore sends once, and a claim left by a crash is retried after two minutes.
- **Lateness**: a due row more than 60 minutes late is dropped with `result = 'expired'` and not sent (NTF-03).
- **Evening reminder content**: skipped when every due goal is an answered day (NTF-01). "Answered" is re-read at send time, not at row creation.
- **Alternatives**: Railway cron (TEC-05 rejects it); a job queue (`docs/tech-stack.md` forbids).

### 9. Combined reminder row and the unique rule
- **Decision**: `notifications` has a unique index on `(user_id, goal_id, kind, date)` created with `NULLS NOT DISTINCT`, so two rows with no goal on the same date collide (requirements note on the combined reminder). This needs Postgres 15 or later.
- **If the hosted version is older than 15**: use a partial unique index for the rows with no goal. Decided only if the check on Railway fails.

### 10. Closing days is safe to run twice and runs on read
- **Decision**: `closeDueDays(now)` lives in `packages/db` and calls `packages/core`. It sets `closed_at` on check-ins whose day has passed the evening time and rewrites the `goal_days` rows from that date forward, in one transaction, with an advisory lock per goal. Running it twice gives the same rows. The worker calls it each pass, and the web data loaders call it before reading (TEC-09).
- **Rebuild**: `rebuildGoal(goalId)` deletes and recomputes all `goal_days` for a goal from answers (Constitution IV). Any answer change calls it from that date forward (STA-04).

### 11. Answers: one write per tap
- **Decision**: A tap is one `POST /api/answers` that upserts the answer for `(check_in, question)` and returns the new score and status for that goal. The server refuses an answer for a closed day with a plain message (CHK-06, CHK-04). The check-in row is created on the first tap or first open.
- **Not in release 1**: offline queue, notes, comeback behaviour (release 2 and 5).

### 12. Plain-text rendering and logging
- **Decision**: React escapes all text. No `dangerouslySetInnerHTML` anywhere (QLT-07), enforced by a lint rule once linting is set up. A small logger writes an allowlist of fields (route, status, duration, error code). Request bodies, cookies, goal text, answers and subscription endpoints are never logged (QLT-11).

### 13. Performance and accessibility checks without new libraries
- **QLT-04**: the dashboard and check-in are server-rendered with little client script, so content arrives with the first response. The 2.5 second check is run with Chrome's built-in Lighthouse on the Railway address in mobile mode with default settings, and the numbers go in the release notes. No Lighthouse package is added.
- **QLT-05**: Playwright at phone size checks that every button is at least 44 by 44 pixels and that status, dots and buttons have accessible names. Contrast is fixed by a small token table (text and background pairs) checked once in the plan's design tokens, since an automated checker is not in the tech stack.

### 14. Migrations and environments
- **Decision**: `drizzle-kit generate` writes SQL migrations into `packages/db/migrations`. `pnpm db:migrate` applies them with Drizzle's migrator. On Railway the command runs as a pre-deploy step before either service starts (TEC-11). Migrations are additive only (add columns and tables, never drop or rename in the same release as the code that stops using them).
- **First migration**: `CREATE EXTENSION IF NOT EXISTS pgcrypto`, all release 1 tables, and one `users` row with an empty password hash and the time zone `Asia/Kolkata`.
- **Environments**: there is one Railway environment, with its own database, password and keys (TEC-12). It is also the only place the app is checked, so deploys go live at once and migrations are additive only. Each service's build and start commands (from the repo root, using `pnpm --filter`), watch paths (the service folder plus `/packages/**`) and pre-deploy command are set in the Railway dashboard and written down in `docs/railway.md`. No per-service config file is used, because Railway's own docs mark config-as-code as deprecated (owner's decision, 2027-01-01) (TEC-10).

### 15. Tests
- **Decision**: Vitest in every package. Test-first order: `core` (status vectors, properties, dates), then `goal-format`, then `db` against a local Docker Postgres, then `notifications`, then Playwright for the pages. The five test vectors and five properties in "Status rules" are automated in `packages/core`, with the property tests over all 262,144 nine-day patterns using `fast-check` (the patterns can also be enumerated directly, since the space is finite; `fast-check` drives the shrinking and reports).
- **Rationale**: Constitution X and the project rules.

### 16. Clock seam for tests
- **Decision**: `packages/db/src/clock.ts` exports `now(override?)` and is exposed as `@goal-tracker/db/clock`, which imports nothing else, so the proxy can use it without the database driver. It returns the real time, and returns the override instant only when `ALLOW_TEST_CLOCK` is `true`. The web app passes the `x-test-now` request header to it, so each Playwright scenario sets its own moment. The worker pass is `runPass(now)`, so its tests pass any moment directly and the worker never reads an override. The session expiry, the wrong-password window and the proxy read the time through the same `now()`: the session and rate-limit functions take the moment as an argument, and only their callers read the clock.
- **Rationale**: `packages/core` already takes "now" as an argument (Constitution III), but the web server's own code would read the real clock, and Playwright's clock only affects the browser. Without this, the dated acceptance scenarios (18 December 2026, 12:20 AM on the 21st, 11:30 PM, a phone last used 89 days ago) cannot run against the web app.
- **Safety**: the variable is added to `docs/tech-stack.md` and is never set on Railway. A test shows the override is ignored when it is off, and the deploy task checks it is unset.
- **Alternatives**: a test-only route to set the time (one more unauthenticated-looking route to guard); faking the system time in the server process (affects every library).

## Approved additions

These libraries are not in `docs/tech-stack.md`. The owner approved all three on 2026-12-18, with `pg` as the driver. Each has a one-line reason.

| Item | Reason | Recommendation |
| --- | --- | --- |
| `pg` (Postgres driver) | Drizzle needs a driver to reach Postgres, and none is listed | Add `pg` |
| ESLint with `typescript-eslint` and `@next/eslint-plugin-next` | `pnpm lint` is a required command and no linter is listed | Add |
| `@types/node`, `@types/react`, `@types/react-dom`, `@types/luxon`, `@types/web-push`, `@types/pg` | The listed libraries have no built-in types for strict TypeScript | Add, as dev dependencies only |

Already counted as part of the listed tools, so not extra: `react` and `react-dom` (Next.js needs them), `drizzle-kit` (Drizzle's migration tool), `@tailwindcss/postcss` (Tailwind's build plugin).

The plan does not use: a TypeScript runner, a Lighthouse package, an accessibility checker, a rate-limit library or a JWT library.

## Checks on Railway (T097)

- **Postgres version**: 15 or later. The `NULLS NOT DISTINCT` unique index in the first migration applied on Railway's database on 2027-01-01, and that syntax needs 15. The partial-index fallback in Decision 9 is not needed.
- **Forwarded address**: the first entry of `x-forwarded-for` is the real client address, so `clientAddress` needs no change. On 2027-01-01 seven wrong passwords were sent to the live address, each with a different made-up `X-Forwarded-For` value. The sixth was refused with 429, so Railway overwrites any value the client sends and the first entry cannot be faked. A sign-in from a phone on mobile data then worked while this computer's address was locked out, so the limit is per visitor and not shared.
