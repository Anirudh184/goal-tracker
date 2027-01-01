# Implementation Plan: Release 1 – Launch

**Branch**: `001-release-1-launch` | **Date**: 2026-12-18 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/001-release-1-launch/spec.md`, the Technical constraints and Data model in `docs/requirements.md`, and `docs/tech-stack.md`.

## Summary

Release 1 lets the one owner sign in with a password, add a goal by pasting JSON, answer yes/no questions each night, and see each goal's status, last 14 days and time elapsed. An evening reminder arrives on the Android phone. It covers 49 requirements (GOAL, CHK, STA, DSH, NTF, QLT) plus the technical constraints TEC-01 to TEC-12.

Approach: a pnpm workspace with two services. `web` (Next.js) serves pages and requests. `worker` (plain Node) runs every minute: it closes days, then sends due reminders. Both use the same pure rules in `packages/core`, the same goal checks in `packages/goal-format`, and the same database code in `packages/db`. The rules (status, scoring, dates, goal import) are written test-first. See [research.md](research.md) for decisions, [data-model.md](data-model.md), [contracts/](contracts/) and [quickstart.md](quickstart.md).

## Technical Context

**Language/Version**: TypeScript in strict mode everywhere (TEC-01). Node 22 or later. The TypeScript version is pinned after checking that Next.js, Vitest and the linter support it (research.md, Versions)
**Primary Dependencies**: Next.js with the App Router, React, Drizzle (with `drizzle-kit`), Zod, Luxon, `web-push`, `bcryptjs`, Tailwind CSS. All from `docs/tech-stack.md`. Three unlisted additions approved by the owner: `pg`, ESLint with its TypeScript and Next plugins, and `@types/*` packages (see Complexity Tracking)
**Storage**: Postgres on Railway with the `pgcrypto` extension, accessed only through `packages/db` (TEC-02). Dates as local calendar dates, moments in UTC (TEC-08)
**Testing**: Vitest in every package, `fast-check` for the status properties, Playwright at phone size for the pages. Local Docker Postgres for database tests
**Target Platform**: Railway (web and worker services, one environment, TEC-12). Client is Chrome on Android as an installed web app
**Project Type**: Web application and a background worker in one pnpm monorepo
**Performance Goals**: Dashboard and check-in main content within 2.5 seconds in a mobile Lighthouse run with default settings (QLT-04). Reminder within one minute of its due time (NTF-03)
**Constraints**: No AI call from the app (Constitution VI). The web app reads the time only through `now()` (`@goal-tracker/db/clock`), which honours a test override only when `ALLOW_TEST_CLOCK` is `true`. The worker passes the real time to `runPass(now)` and never reads an override (research.md, Decision 16). One signed-in session needed for every data request (QLT-03). Logs hold no secrets or personal text (QLT-11). Migrations never break the running version (TEC-11)
**Scale/Scope**: One owner, one or a few phones, at most a handful of active goals, up to 7 questions each. No scale work needed

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

| Principle | How the plan meets it | Status |
| --- | --- | --- |
| I. One bad day is noise | The algorithm in "Status rules" is transcribed as written. Copy for scores and results is in `packages/notifications` and the web app and is reviewed against this rule | Pass |
| II. Owner's answers are the only source of scores | Only `PUT .../answers/{question}` writes `answers`. Import, worker and (later) Claude have no write path to answers | Pass |
| III. Same answers, same status | `computeStatus` and the date rules are pure functions in `packages/core` with "now" and the zone as arguments (contracts/core-functions.md) | Pass |
| IV. Answers are never lost | One write per tap. `goal_days` is derived and `rebuildGoal` can recompute it from answers (research.md, Decision 10) | Pass |
| V. The night must be easy | One screen per goal, taps only, result line after each goal. A taps-only Playwright test and a timed three-goal run on the phone check SC-002 | Pass |
| VI. The app never calls an AI service | No AI SDK or API call anywhere in either service | Pass |
| VII. Kind words | All user-facing text lives in `apps/web/src/copy.ts` and the notification wording. A test scans those files, and a Playwright run scans the visible text of every page, for streak, broken, failed, lost and missed. Internal enum values are never shown | Pass |
| VIII. Private by default | `proxy.ts` and `requireSession()` guard every page and request, and a test walks every route (research.md, Decision 5) | Pass |
| IX. Small releases | Only release 1 tables and routes are created. Release 2 to 5 columns the requirements say to store are created and unused | Pass |
| X. Test first for rules | Tasks put the `core` and `goal-format` tests before their code. Every vector and property is an automated test | Pass |
| Technical boundaries: libraries | Three unlisted additions, each with a one-line reason below, approved by the owner on 2026-12-18 | Pass |

**After design**: the same table holds. No gate is open and no principle is violated.

## Project Structure

### Documentation (this feature)

```text
specs/001-release-1-launch/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   ├── http-endpoints.md
│   └── core-functions.md
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 output (/speckit-tasks, not created here)
```

### Source Code (repository root)

```text
apps/
├── web/                         # Next.js App Router (TEC-01)
│   ├── app/
│   │   ├── login/               # QLT-01, QLT-13, QLT-14
│   │   ├── (signed-in)/
│   │   │   ├── page.tsx         # Dashboard, DSH-01 to DSH-08
│   │   │   ├── check-in/        # CHK-01 to CHK-11
│   │   │   ├── goals/           # new, [id] (GOAL-01 to GOAL-08)
│   │   │   ├── settings/        # NTF-06, QLT-02
│   │   │   └── setup/           # NTF-05
│   │   └── api/                 # session, goals, answers, push, health
│   ├── proxy.ts                 # Cheap session check, Next.js 16 name for middleware (QLT-03)
│   ├── public/                  # sw.js, manifest, icons
│   ├── src/                     # auth, rate limit, logger, copy.ts (all user-facing text), data loaders
│   └── tests/                   # Playwright at phone size
└── worker/
    ├── src/                     # One-minute loop: close days, create, claim, send
    └── tests/

packages/
├── core/                        # Pure rules: status, scoring, dates (TEC-03)
├── db/                          # Schema, migrations, queries, closeDueDays, rebuildGoal (TEC-02)
├── goal-format/                 # Extraction, Zod, rule checks, JSON Schema (TEC-04)
└── notifications/               # Message texts, push sending (TEC-06, TEC-07)

docs/
├── requirements.md
└── tech-stack.md
```

**Structure Decision**: The layout in "Repository layout" of `docs/requirements.md`, without `packages/connector`, which is release 3. Packages are compiled with `tsc` and consumed from `dist` (research.md, Decision 1).

### Services on Railway

| Service | Build and start from the repo root | Watch paths | Notes |
| --- | --- | --- | --- |
| web | `pnpm --filter @goal-tracker/web...` build and start | `/apps/web/**`, `/packages/**` | Single instance, because the wrong-password counter is in memory |
| worker | `pnpm --filter @goal-tracker/worker...` build and start | `/apps/worker/**`, `/packages/**` | Always on, not Railway cron (TEC-05) |
| Postgres | Railway database | | One database for the one environment (TEC-12) |

Migrations run once per release as a pre-deploy step, before either service starts (TEC-11). Push to `main` deploys.

## Build Order

Each stage ends with its tests passing. Details become tasks in `/speckit-tasks`.

1. **Workspace and tooling**: install dependencies, build setup, test runner, `pnpm dev`, `test`, `lint`, `typecheck`, `db:migrate` working from the root.
2. **Rules, test first**: `core` tests (five vectors, five properties, date rules, scoring), then code. Then `goal-format` tests (extraction, all errors, defaults, warnings, 100 KB limit), then code. TEC-03, TEC-04, STA-01 to STA-06, GOAL-02 to GOAL-05.
3. **Database**: schema and first migration, `closeDueDays`, `rebuildGoal`, queries, tested against Docker Postgres. TEC-02, TEC-08, TEC-09, TEC-11.
4. **Sign-in**: password page, cookie, proxy, owner query in `packages/db`, rate limit, "No password set". QLT-01 to QLT-03, QLT-11 to QLT-14.
5. **Goals**: paste, preview, save, duplicate and fifth-goal warnings, archive. GOAL-01 to GOAL-08.
6. **Check-in and dashboard**: answer requests, result line, banner, rows, dots. CHK-01 to CHK-11, DSH-01 to DSH-08, QLT-05, QLT-07, QLT-08.
7. **Notifications**: service worker, subscription, setup page, test message, worker loop, claim and send. NTF-01 to NTF-06, TEC-05 to TEC-07.
8. **Deploy and prove**: Railway environment, dashboard settings written in `docs/railway.md`, watch paths, check of the forwarded address on Railway, Lighthouse run, the phone walkthrough and every acceptance scenario. TEC-10, TEC-12, QLT-04.

## Complexity Tracking

No Constitution Check violations. These unlisted libraries were approved by the owner on 2026-12-18, with the driver chosen as `pg`. `docs/tech-stack.md` requires a one-line reason in the plan for each.

| Addition | Why needed | Listed option rejected because |
| --- | --- | --- |
| `pg` | Drizzle needs a Postgres driver to connect | None of the listed libraries connects to Postgres |
| ESLint, `typescript-eslint`, `@next/eslint-plugin-next` | `pnpm lint` is a required command | No linter is listed |
| `@types/node`, `@types/react`, `@types/react-dom`, `@types/luxon`, `@types/web-push`, `@types/pg` (added 2026-12-18 with the owner's approval, because `pg` ships no types) | Strict TypeScript needs types for libraries that ship none | The libraries listed do not include them |

## Risks and checks

- **TypeScript 7 support**: confirm before pinning (research.md). Fall back to the latest 6.x if a listed tool does not run on 7.
- **Forwarded address** behind Railway for the wrong-password limit: confirm on Railway before QLT-13 is called met.
- **Postgres version** for the nulls-equal unique rule: confirm on Railway (research.md, Decision 9).
- **No backups** (QLT-06 skipped): a lost database loses all answers. Noted in `docs/tech-stack.md`.
