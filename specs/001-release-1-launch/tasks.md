---

description: "Task list for release 1 – Launch"
---

# Tasks: Release 1 – Launch

**Input**: Design documents from `/specs/001-release-1-launch/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Tests for status, scoring, dates and goal import are REQUIRED and are written first (Constitution X). They are listed before the code they cover and MUST fail before it is written. Tests for requests, the worker and the pages are included because the release 1 acceptance scenarios need them.

**Organization**: Tasks are grouped by user story. The stories build on each other in data terms (a goal must exist before it can be answered), so the order below is also the build order. Each story's independent test uses data seeded directly in the database.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1 sign in, US2 add a goal, US3 check-in, US4 dashboard, US5 reminders
- Requirement IDs (GOAL, CHK, STA, DSH, NTF, QLT, TEC) are in brackets and go in the commit message too (project rules)
- Paths follow plan.md. `@gt` below means the `@goal-tracker/` package scope

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: A workspace where `pnpm dev`, `test`, `lint`, `typecheck` and `db:migrate` can run (docs/tech-stack.md, Local development)

- [X] T001 Install pnpm with `corepack enable`, then set `packageManager` in `package.json` to the installed version in place of the `pnpm@10.0.0` placeholder [TEC-01]
- [X] T002 Add dependencies to each `package.json` and run `pnpm install` so `pnpm-lock.yaml` pins exact versions [TEC-01]. `packages/core`: `luxon`, `fast-check`. `packages/goal-format`: `zod`. `packages/db`: `drizzle-orm`, `pg`, `drizzle-kit`. `packages/notifications`: `web-push`. `apps/web`: `next`, `react`, `react-dom`, `bcryptjs`, `tailwindcss`, `@tailwindcss/postcss`, `@playwright/test`. Root dev: `typescript`, `vitest`, `eslint`, `typescript-eslint`, `@next/eslint-plugin-next`, `@types/node`, `@types/react`, `@types/react-dom`, `@types/luxon`, `@types/web-push`, `@types/pg` (added with the owner's approval on 2026-12-18). Then run `pnpm exec playwright install chromium` for the browser tests (a browser download, not a library). Nothing else.
- [X] T003 Check that TypeScript 7.1.2 runs with Next.js 16.5.3, Vitest 5.1.2 and typescript-eslint. If any does not, pin the latest TypeScript 6.x, reinstall and re-run T004 to T009. Record the result under "Versions" in `specs/001-release-1-launch/research.md` [TEC-01]
- [X] T004 [P] Set up `tsc` builds: remove `noEmit` from `tsconfig.base.json`, make each `packages/*/tsconfig.json` a composite project that emits to `dist`, point each package's `exports` at `dist`, and add a root `build` script that runs `tsc -b` (research.md, Decision 1) [TEC-01]
- [X] T005 [P] Add `vitest.config.ts` and a `test` script to every package, so root `pnpm test` runs them all [Constitution X]
- [X] T006 [P] Create `eslint.config.js` with `typescript-eslint` and the Next plugin, a rule that forbids `dangerouslySetInnerHTML`, and `lint` and `typecheck` scripts in each package [QLT-07]
- [X] T007 [P] Create `docker-compose.yml` for a local Postgres (version 15 or later) separate from Railway, and check `.env.example` lists `DATABASE_URL`, `SESSION_SECRET`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `APP_URL`, `ALLOW_TEST_CLOCK` with no values [TEC-02]
- [X] T008 [P] Create the Next.js App Router skeleton in `apps/web`: `next.config.ts`, `postcss.config.mjs`, `app/layout.tsx`, `app/globals.css` with Tailwind, and `dev`, `build`, `start` scripts. Confirm the request-gate file in Next.js 16.5.3 is `proxy.ts` (renamed from `middleware.ts`). Add `apps/web/playwright.config.ts` with a phone-size project whose web server sets `ALLOW_TEST_CLOCK=true` [TEC-01]
- [X] T009 [P] Create the worker skeleton in `apps/worker/src/index.ts`: starts, logs one line, exits cleanly on SIGTERM. Add `build` and `start` scripts [TEC-01, TEC-05]

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The pure rules, the schema and day closing. Every story needs these.

**CRITICAL**: No user story starts until this phase is complete.

### Tests first (rules)

- [X] T010 [P] Write `packages/core/src/status.vectors.test.ts` with the five test vectors in "Status rules" of `docs/requirements.md`, including "Unanswered night ends a run". Scores as `{ good, due }` pairs, `None` as an unanswered day [STA-01]
- [X] T011 [P] Write `packages/core/src/status.properties.test.ts`: enumerate all 262,144 nine-day patterns of bad, minimum-only, full and unanswered days on a four-question goal, and check the five properties; use `fast-check` for reporting and shrinking [STA-01]
- [X] T012 [P] Write `packages/core/src/score.test.ts`: `isGoodDay(2,3)` is true, `isGoodDay(1,3)` is false, exact comparison at one-third and two-thirds, average of the last five scores as an exact fraction, daily score is good over due [STA-02, STA-03]
- [X] T013 [P] Write `packages/core/src/dates.test.ts`: `trackingStart` (added 3 PM on 18 Dec with start 1 Dec gives 18 Dec; added 11:30 PM gives next day; future start), `defaultEndDate` (18 Dec 2026 gives 18 Mar 2027; 30 Nov 2026 gives 28 Feb 2027; start 1 Sep 2026 added 18 Dec gives 18 Mar 2027), `isOpen` at 12:20 AM on the 21st for the 20th, at exactly the evening time and one minute either side, `dayNumber` ("Day 1 of 91", day 18), all with "now" and the zone as arguments [TEC-08, GOAL-05, DSH-04]
- [X] T014 [P] Write `packages/core/src/days.test.ts`: `dueQuestions` (weekdays, `active_from`, `active_to`), `scheduledDays` (active weekdays only, both ends included), `dotWindow` for the last 14 calendar days with all five dot kinds, non-scheduled days ignored and not breaking a run [STA-05, DSH-03]

### Rules, then schema

- [X] T015 Implement `computeStatus` and `isGoodDay` in `packages/core/src/status.ts`, transcribing the algorithm in "Status rules" exactly, with whole-number comparisons and days in status from the first scored or closed day, until T010 to T012 pass [STA-01, STA-02, STA-03, STA-06, TEC-03]
- [X] T016 Implement `trackingStart`, `defaultEndDate`, `isOpen`, `dayNumber` in `packages/core/src/dates.ts` using Luxon, with "now" and the zone as arguments, until T013 passes [TEC-03, TEC-08]
- [X] T017 Implement `dueQuestions`, `scheduledDays`, `dotWindow` in `packages/core/src/days.ts` and export everything from `packages/core/src/index.ts`, until T014 passes [STA-05, DSH-03, TEC-03]
- [X] T018 Define the 10 release 1 tables in `packages/db/src/schema.ts` exactly as in `data-model.md`, with Drizzle [TEC-02]
- [X] T019 Generate the first migration into `packages/db/migrations`: `CREATE EXTENSION IF NOT EXISTS pgcrypto`, all tables, a unique index on `notifications (user_id, goal_id, kind, date)` with nulls treated as equal, and one `users` row with an empty password hash and `Asia/Kolkata`. Add `packages/db/src/migrate.ts` and the `db:migrate` script. Migrations are additive only [TEC-02, TEC-11, QLT-14]
- [X] T020 [P] Create the database test harness: `packages/db/vitest.config.ts`, a global setup that migrates a fresh database in Docker, and `packages/db/src/migrate.test.ts` (an empty database migrates, exactly one `users` row, empty hash, the combined-reminder uniqueness holds) [TEC-11]
- [X] T021 [P] Write `packages/db/src/closing.test.ts`: a day closed partly answered scores with the remaining due questions as not good (2 of 4 gives 2/4); a day closed with no answers is `not_answered`; the first unanswered day is left out; running `closeDueDays` twice gives identical rows; `rebuildGoal` after deleting every `goal_days` row gives identical rows; changing an answer recalculates from that date forward; every open scheduled day has an `open` row, including today for a goal with no taps, and a goal saved today has its rows at once [CHK-07, CHK-08, STA-04, TEC-09]
- [X] T022 Implement `closeDueDays(now)` and `rebuildGoal(goalId)` in `packages/db/src/closing.ts`, calling `packages/core`, in one transaction with a per-goal advisory lock. `rebuildGoal` writes a row for every scheduled day up to today: `open` when the day is open and not yet an answered day, otherwise `scored` or `not_answered`. Until T021 passes [TEC-09, STA-04, CHK-07, CHK-08, Constitution IV]

### Shared web foundations

- [X] T023 [P] Create `apps/web/src/logger.ts`, a logger that writes only an allowlist of fields (route, status, duration, error code), with `apps/web/src/logger.test.ts` showing bodies, cookies and goal text never appear [QLT-11]
- [X] T024 [P] Define design tokens (status colours with icon and word, large tap targets of at least 44 by 44 pixels, WCAG AA text and background pairs in a checked table) in `apps/web/app/globals.css` and `apps/web/src/ui/tokens.ts`, and a mobile-first base layout in `apps/web/app/layout.tsx`. Create `apps/web/src/copy.ts`, the one file that holds every user-facing string, so wording can be checked [QLT-05, Constitution VII]
- [X] T025 [P] Write `apps/web/tests/kind-words.test.ts`, which reads every string value in `apps/web/src/copy.ts`, `packages/notifications/src/wording.ts` and `packages/goal-format/src/messages.ts` (test files excluded) and fails if any contains the words streak, broken, failed, lost or missed [Constitution VII, NTF-06]
- [X] T026 [P] Write `packages/db/src/clock.test.ts` first, then implement `packages/db/src/clock.ts` exporting `now(override?: string)`. `clock.ts` imports nothing else, and `packages/db/package.json` exposes it as the subpath export `@goal-tracker/db/clock`, so the proxy can import it without loading the database driver. It returns the real time. It returns the given instant only when the environment variable `ALLOW_TEST_CLOCK` is `true`, and ignores the override in every other case. Cover: no override, override with the variable on, override with the variable off or unset (ignored); the clock module has no imports [Constitution III, STA-01]
- [X] T027 Confirm `pnpm dev`, `pnpm test`, `pnpm lint`, `pnpm typecheck` and `pnpm db:migrate` all run from the repository root [TEC-01]

**Checkpoint**: Status, dates and closing pass their tests. The database migrates from empty.

---

## Phase 3: User Story 1 – Open the app only with the password (Priority: P1) 🎯 MVP

**Goal**: Only the owner, with the password, can see or change anything.

**Independent Test**: Open the app with no session and see only the password page and 401 on data requests. Set a password with the SQL command, sign in, and reach a signed-in page.

### Tests first

- [X] T028 [P] [US1] Write `apps/web/src/auth/session.test.ts`: `verifySession(cookie, now)` accepts a cookie 89 days after last use and refuses one 91 days after, and `signSession(fingerprint, now)` re-issues it on use; the fingerprint stops matching when the stored hash changes; a tampered cookie is rejected [QLT-02, QLT-12]
- [X] T029 [P] [US1] Write `apps/web/src/auth/rateLimit.test.ts`: the functions take `now` as an argument, `check(address, now)` and `recordFailure(address, now)`; five wrong passwords in 15 minutes from one address, the sixth is refused for 15 minutes even if right (a try 14 minutes later is refused, one 16 minutes later is allowed, with no fake timers), other addresses are unaffected, and a valid session is never checked against it [QLT-13]
- [X] T030 [P] [US1] Write `apps/web/tests/auth.spec.ts` (Playwright, phone size) for the five US1 scenarios in spec.md: no session shows the password page and returns no data; changing the hash with the SQL command signs out and refuses the old password; the sixth wrong try is refused while a signed-in phone still works, still refused at 14 minutes later and allowed at 16; a new database shows "No password set" with no way to set one; a phone last used 89 days ago needs no password and one last used 91 days ago is asked for it; each scenario sets its moment with an `x-test-now` request header read through `now()` [QLT-03, QLT-12, QLT-13, QLT-14, QLT-02]

### Implementation

- [X] T031 [US1] Write `packages/db/src/users.test.ts` first, then implement `packages/db/src/users.ts` with `getOwner()` returning the password hash, time zone and evening time. The web app and the worker read the `users` row only through it. Cover an empty hash and a changed hash [TEC-02, QLT-12, QLT-14]
- [X] T032 [US1] Implement the signed cookie in `apps/web/src/auth/session.ts` with Node `crypto` HMAC from `SESSION_SECRET`, a keyed fingerprint of the stored hash, HTTP-only, Secure, SameSite=Lax; `signSession(fingerprint, now)` and `verifySession(cookie, now)` take the moment as an argument and never read the clock [QLT-02, QLT-12]
- [X] T033 [US1] Implement `apps/web/src/auth/password.ts`: read the owner through `getOwner()` from `packages/db` and compare with `bcryptjs` (accepts hashes written by `crypt(..., gen_salt('bf', 12))`); report "no password set" when the hash is empty [QLT-01, QLT-12, QLT-14]
- [X] T034 [US1] Implement `apps/web/src/auth/rateLimit.ts`: in-memory counter keyed by the client address from the forwarded header, helper `clientAddress(request)`; `check(address, now)` and `recordFailure(address, now)` take the moment as an argument [QLT-13]
- [X] T035 [US1] Implement `requireSession()` in `apps/web/src/auth/guard.ts` (signature, expiry, then the fingerprint from `getOwner()`) and `apps/web/proxy.ts` (exports `proxy`; cheap check of signature and expiry, redirects to `/login`; its matcher excludes `/login`, `/api/session`, `/api/health`, `_next/static`, `_next/image`, `sw.js`, `manifest.webmanifest` and icons, which carry no data; it is never the only gate; it reads the time with `now(request.headers.get('x-test-now'))` from `@goal-tracker/db/clock`, and so does `requireSession()`) [QLT-03]
- [X] T036 [US1] Implement `POST` and `DELETE` in `apps/web/app/api/session/route.ts` per `contracts/http-endpoints.md`: 200 sets the cookie, 401 for a wrong password, 429 with `retryAfterSeconds`, 204 on sign out; passes `now(...)` to `signSession` and to the rate limiter [QLT-01, QLT-02, QLT-13]
- [X] T037 [US1] Create `apps/web/app/login/page.tsx`: one password field, no user name, no sign-up, "forgot password" or change-password screen; when no password is set, only "No password set" is shown and nothing else [QLT-01, QLT-14]
- [X] T038 [P] [US1] Create `apps/web/app/api/health/route.ts` returning `{ "ok": true }` when the database answers, with no session [QLT-03]
- [X] T039 [P] [US1] Create `apps/web/app/(signed-in)/settings/page.tsx` with a "Sign out" button that calls `DELETE /api/session` [QLT-02]
- [X] T040 [US1] Write `apps/web/tests/guard.spec.ts`: enumerate every page and route file under `apps/web/app` and assert each returns no data without a session, except `/login`, `/api/health`, `POST /api/session` (it returns no data without the right password) and the static files the proxy skips (`sw.js`, `manifest.webmanifest`, icons) [QLT-03]

**Checkpoint**: The app is private. This alone is a deployable MVP shell.

---

## Phase 4: User Story 2 – Add a goal by pasting JSON (Priority: P1)

**Goal**: The owner pastes or chooses a goal, sees every error together or a read-only preview, and saves it.

**Independent Test**: Paste a valid goal, check the preview and save it; paste an invalid goal and see every error listed with nothing saved.

### Tests first (goal import)

- [X] T041 [P] [US2] Write `packages/goal-format/src/extract.test.ts`: JSON alone; inside a Markdown code block; with chat text before and after; zero objects is an error; two objects is an error; input over 100 KB is refused before parsing; markup in text stays plain text [GOAL-02, QLT-07]
- [X] T042 [P] [US2] Write `packages/goal-format/src/parse.test.ts`: every row of the field table in "Goal format" (required fields, lengths, defaults, `questions` 1 to 7, `weekdays` within `active_days`, one `minimum` and not on a question with `weekdays`, all questions with `weekdays` is invalid, `target` start differs from goal, 30 actions, minutes 10/30/60); no title plus a wrong date gives both errors together naming each field; unknown fields become warnings; the minimum question is marked in the result; start date in the past with no end date defaults from today; an end date given and before today is an error [GOAL-03, GOAL-04, GOAL-05]
- [X] T043 [P] [US2] Write `packages/goal-format/src/schema.test.ts`: the generated JSON Schema accepts the example goal from `docs/requirements.md` and rejects a goal with no `questions` [TEC-04]
- [X] T044 [P] [US2] Write `packages/db/src/goals.test.ts`: saving stores the goal, questions, actions and raw JSON with its source; `tracking_start` is the next day when added after the evening time; `sort_order` follows the order added; duplicate title found after trimming and ignoring case among active goals only; fifth active goal reported; archive sets `archived` once and refuses a second time and any move back; saving a goal creates its `goal_days` rows [GOAL-01, GOAL-06, GOAL-07, GOAL-08]

### Implementation

- [X] T045 [US2] Implement `extractGoalJson` in `packages/goal-format/src/extract.ts` (balanced-brace scan that respects strings) until T041 passes [GOAL-02, QLT-07]
- [X] T046 [US2] Define the goal shape in Zod 4 in `packages/goal-format/src/schema.ts` with lengths and enums from "Goal format" [TEC-04]
- [X] T047 [US2] Implement `parseGoal` in `packages/goal-format/src/parse.ts`: Zod shape checks plus the rule checks, all errors collected with a field path and a plain-word message, all message text in `packages/goal-format/src/messages.ts`, defaults filled in, minimum marked, warnings for unknown fields, until T042 passes [GOAL-03, GOAL-04, GOAL-05]
- [X] T048 [US2] Add `packages/goal-format/scripts/emit-schema.mjs` (plain JavaScript, because no TypeScript runner is used) that writes `packages/goal-format/goal.schema.json` with `z.toJSONSchema`, wire it as a build step, and commit the output, until T043 passes [TEC-04]
- [X] T049 [US2] Implement goal queries in `packages/db/src/goals.ts`: `saveGoal`, `findDuplicateTitle`, `countActiveGoals`, `archiveGoal`, `listActiveGoals`, with `saveGoal` calling `rebuildGoal` for the new goal in the same transaction, until T044 passes [GOAL-01, GOAL-06, GOAL-07, GOAL-08]
- [X] T050 [US2] Implement `POST /api/goals/preview` in `apps/web/app/api/goals/preview/route.ts` per the contract: size check, extract, parse, duplicate and active count, nothing saved; reads the time only through `now()` from `packages/db` [GOAL-03, GOAL-05, GOAL-06, GOAL-07]
- [X] T051 [US2] Implement `POST /api/goals` in `apps/web/app/api/goals/route.ts`: same checks, 422 with errors, 409 with `duplicateOf` unless `confirmDuplicate`, 201 on save with `source` stored; reads the time only through `now()` from `packages/db` [GOAL-01, GOAL-03, GOAL-06]
- [X] T052 [US2] Implement `POST /api/goals/[id]/archive` in `apps/web/app/api/goals/[id]/archive/route.ts`: requires `confirm: true`, 204, 409 if already archived [GOAL-08]
- [X] T053 [US2] Create `apps/web/app/(signed-in)/goals/new/page.tsx`: paste box and `.json` file chooser, all errors in one list, the read-only preview with defaults and the minimum question marked, the duplicate confirmation, the fifth-goal focus warning, then Save. All imported text rendered as plain text [GOAL-01, GOAL-02, GOAL-03, GOAL-04, GOAL-05, GOAL-06, GOAL-07, QLT-07]
- [X] T054 [US2] Create `apps/web/app/(signed-in)/goals/[id]/page.tsx` with an Archive button that asks for confirmation naming the goal, and no restore control [GOAL-08]
- [X] T055 [US2] Write `apps/web/tests/goals.spec.ts` (Playwright) for the US2 scenarios in spec.md (errors listed together and nothing saved, code block with chat text accepted, unknown field warning, duplicate confirmation ignoring case, fifth-goal warning, archive with confirmation and no restore) [GOAL-01, GOAL-02, GOAL-03, GOAL-04, GOAL-06, GOAL-07, GOAL-08]

**Checkpoint**: Goals can be added and archived. Guard test T040 still passes.

---

## Phase 5: User Story 3 – Answer the nightly check-in (Priority: P1)

**Goal**: One screen per due goal with large Yes and No buttons, saved at once, scored and shown in a result line.

**Independent Test**: With a seeded goal, answer every question, check the saved answers and the result line, change one answer and check the recalculation.

### Tests first

- [X] T056 [P] [US3] Write `packages/db/src/answers.test.ts`: an answer is an upsert and the latest tap wins; a closed day refuses a new or changed answer; a day becomes an answered day when every due question has an answer; leaving halfway keeps every answer; a change recalculates scores and status from that date forward; no code path other than the answer write creates an answer [CHK-02, CHK-03, CHK-04, CHK-07, STA-04, Constitution II]
- [X] T057 [P] [US3] Write `apps/web/src/checkin/resultLine.test.ts`: the line shows score, status and whether the status changed; a not-good day adds the minimum question as tomorrow's small step; the sample text from CHK-09 ("0 of 4 today. Still on track: one day like this does not change it. Tomorrow's small step: read at least one page.") is produced; no forbidden word appears [CHK-09, Constitution I, Constitution VII]
- [X] T058 [P] [US3] Write `apps/web/tests/check-in.spec.ts` (Playwright, phone size) for the US3 scenarios in spec.md: one goal per screen and finishing one opens the next; yes and no only; leaving halfway keeps answers; a reminder for the 20th opened at 12:20 AM on the 21st saves to the 20th (the moment is set with an `x-test-now` request header read through `now()`); yesterday is a quiet link and older days are never offered; a closed date shows a message and opens today; "Nothing to answer today" on a day with no due goals [CHK-01, CHK-02, CHK-03, CHK-05, CHK-06, CHK-11]
- [X] T059 [P] [US3] Write `apps/web/tests/check-in-taps.spec.ts` (Playwright, phone size): seed three goals with four questions each and complete the whole check-in using only taps, with no text field or keyboard on any check-in screen [CHK-01, CHK-02, Constitution V]

### Implementation

- [X] T060 [US3] Implement answer queries in `packages/db/src/answers.ts`: `getCheckInState(date)`, `saveAnswer(goalId, date, questionId, value, now)` (creates the check-in on the first tap, then recalculates through `rebuildGoal` from that date) until T056 passes [CHK-03, CHK-04, CHK-07, STA-04]
- [X] T061 [US3] Implement `PUT /api/check-ins/[goal]/[date]/answers/[question]` in `apps/web/app/api/check-ins/[goal]/[date]/answers/[question]/route.ts` per the contract, returning the score, status, `statusChanged`, `dayIsAnswered` and `nextStep`; 409 `{ closed: true }` for a closed day; reads the time only through `now()` from `packages/db` [CHK-02, CHK-03, CHK-04, CHK-07]
- [X] T062 [US3] Implement `GET /api/check-in` in `apps/web/app/api/check-in/route.ts`: goals due on the date with their due questions, saved answers and whether the date is open; calls `closeDueDays` first; reads the time only through `now()` from `packages/db` [CHK-01, CHK-06, TEC-09]
- [X] T063 [US3] Implement `apps/web/src/checkin/resultLine.ts` until T057 passes [CHK-09]
- [X] T064 [US3] Create `apps/web/app/(signed-in)/check-in/page.tsx` and a goal screen component: the goal's questions with large Yes and No buttons (at least 44 by 44 pixels), each tap sent at once, and no skip or partial control [CHK-01, CHK-02, CHK-03, QLT-05]
- [X] T065 [US3] Add the flow to the check-in page: after the last question the result line is shown, then the next due goal opens, and the first goal due that is not answered is chosen when `goal` is missing [CHK-01, CHK-09]
- [X] T066 [US3] Add date handling to the check-in page: today first with yesterday as a quiet link when both are open and not older days; `?date=` goes to that date; a closed date shows a message and opens today; a day with no due goals shows "Nothing to answer today" [CHK-04, CHK-05, CHK-06, CHK-11]

**Checkpoint**: Answers are saved, scored and recalculated. The check-in works with notifications off.

---

## Phase 6: User Story 4 – See status on the dashboard (Priority: P2)

**Goal**: The home page answers "how am I doing?" in five seconds.

**Independent Test**: Seed a goal with known answers and check every row element against the status rules.

### Tests first

- [X] T067 [P] [US4] Write `apps/web/tests/dashboard.spec.ts` (Playwright, phone size) for the US4 scenarios in spec.md and the date acceptance scenarios (each sets its moment with an `x-test-now` request header read through `now()`): no goals shows how to add the first one; JSON without dates added on 18 December 2026 shows "Day 1 of 91"; a goal started 1 December added 18 December at 3 PM has day 18 and first scored day 18 December; a goal added at 11:30 PM starts the next day; "Starts on 4 January" and "Finished on 18 March"; a slipping row says "Two good days in a row move this up."; the banner appears only when today is open and not fully answered; rows are in the order added [DSH-01, DSH-04, DSH-05, DSH-06, DSH-07, DSH-08, GOAL-05]
- [X] T068 [P] [US4] Write `apps/web/src/ui/dots.test.tsx` and `apps/web/src/ui/statusBadge.test.tsx`: five dot kinds differ in shape as well as colour, an answered open day shows good or not good, status shows colour, icon and word together, every dot and badge has an accessible name [DSH-02, DSH-03, QLT-05]

### Implementation

- [X] T069 [US4] Write `packages/db/src/goalDays.test.ts` first, then implement `packages/db/src/goalDays.ts` with `listActiveGoalsWithDays(db)` (no date: the row needs every day's status), so the dashboard reads the database only through `packages/db` [TEC-02, DSH-01, DSH-03]
- [X] T070 [US4] Implement `apps/web/src/dashboard/loadDashboard.ts`: calls `closeDueDays`, reads active goals in the order added and their days through `listActiveGoalsWithDays` in `packages/db`, builds each row through `packages/core` (status, days in status or "New", dot window, day N of M, start or finish text); reads the time only through `now()` from `packages/db` [DSH-01, DSH-02, DSH-03, DSH-04, DSH-08, STA-06, TEC-09]
- [X] T071 [P] [US4] Create `apps/web/src/ui/StatusBadge.tsx` with colour, icon and word together and "On track for N days" or "New" [DSH-02, QLT-05]
- [X] T072 [P] [US4] Create `apps/web/src/ui/Dots.tsx` with the five shapes and screen-reader text [DSH-03, QLT-05]
- [X] T073 [US4] Create `apps/web/src/ui/GoalRow.tsx`: status badge, days in status, dots, "Day 24 of 91" visually separate from status, the way-back line for slipping and off track, "Starts on" and "Finished on" states [DSH-02, DSH-03, DSH-04, DSH-06, DSH-08]
- [X] T074 [US4] Create `apps/web/app/(signed-in)/page.tsx`: the check-in banner when today is open and not fully answered, one row per active goal at the top, and the empty state telling the owner how to add the first goal [DSH-01, DSH-05, DSH-07]

**Checkpoint**: Status test vectors are visible end to end. Rows match `computeStatus`.

---

## Phase 7: User Story 5 – Get an evening reminder on the phone (Priority: P2)

**Goal**: One reminder at the evening time, once, covering goals not yet answered, with a setup walk-through and a test message.

**Independent Test**: Run setup, send a test message, then check one reminder for an unanswered goal at the evening time, and none when all are answered.

### Tests first

- [X] T075 [P] [US5] Write `packages/notifications/src/wording.test.ts`: "Two goals to answer. It takes about a minute." and its other counts, a fixed tag per kind, date and goal, an absolute link built from `APP_URL` as `/check-in?date=<date>`, no forbidden word [NTF-01, NTF-04, Constitution VII]
- [X] T076 [P] [US5] Write `packages/notifications/src/send.test.ts` with `web-push` mocked: high urgency, a 60-minute lifetime, the tag sent as the topic, a 404 or 410 result reported as expired [NTF-04, TEC-06]
- [X] T077 [P] [US5] Write `packages/db/src/notifications.test.ts`: the combined reminder is unique per date; claiming is atomic so two claimers get one; a claim older than two minutes can be retried; a row more than 60 minutes late is marked expired and not sent; an expired subscription is deleted [NTF-03, NTF-04, TEC-07]
- [X] T078 [P] [US5] Write `apps/worker/src/pass.test.ts` with Postgres, calling `runPass(now)` with chosen moments: closing runs before any message (NTF-02); no reminder when every goal is answered by 9 PM (NTF-01); a restart at 11 PM sends exactly one reminder (TEC-07); a send after an interruption replaces rather than duplicates (NTF-04); down for 30 minutes still sends, down for 90 minutes drops; a pass run at the due time sends in that same pass, so a message goes out within one minute [NTF-01, NTF-02, NTF-03, NTF-04, TEC-05, TEC-07]
- [X] T079 [P] [US5] Write `apps/web/tests/notifications.spec.ts` (Playwright): setup page steps in order, test message button, warning "didn't arrive" shown when no phone is connected or the last message did not arrive, and the check-in works fully with notifications blocked (moment set with `x-test-now`) [NTF-05, NTF-06, QLT-08]

### Implementation

- [X] T080 [US5] Implement `eveningWording` and `eveningLink(appUrl, date)` in `packages/notifications/src/wording.ts` until T075 passes [NTF-01, NTF-04]
- [X] T081 [US5] Implement `sendPush` in `packages/notifications/src/send.ts` with `web-push`: VAPID from the environment, `urgency: high`, `TTL: 3600`, topic from the tag, until T076 passes [TEC-06, NTF-04]
- [X] T082 [US5] Implement notification queries in `packages/db/src/notifications.ts`: `createDueEvening`, `claim`, `markSent`, `expireLate`, `removeSubscription`, until T077 passes [TEC-07, NTF-03]
- [X] T083 [US5] Implement subscription queries in `packages/db/src/subscriptions.ts` and `POST /api/push/subscriptions` in `apps/web/app/api/push/subscriptions/route.ts` (replaces a row with the same endpoint, never logs it) [NTF-05, QLT-11]
- [X] T084 [P] [US5] Create `apps/worker/src/logger.ts` with the same allowlist as the web logger and a test that endpoints and goal text never appear [QLT-11]
- [X] T085 [US5] Implement one worker pass `runPass(now)` in `apps/worker/src/pass.ts`: close days and rebuild scores, create due evening rows for goals due today that are not an answered day, claim, send with the link built from `APP_URL`, mark the result, re-reading answered state at send time, until T078 passes [NTF-01, NTF-02, NTF-03, TEC-05, TEC-07, TEC-09]
- [X] T086 [US5] Implement the always-on loop in `apps/worker/src/index.ts`: one pass each minute with `runPass(new Date())`, no overlapping passes, clean stop on SIGTERM [TEC-05]
- [X] T087 [US5] Write the service worker `apps/web/public/sw.js` by hand: show the notification with the payload's title and tag, and on tap open `/check-in?date=<date>` and focus an open window [TEC-06, CHK-06]
- [X] T088 [US5] Add `apps/web/public/manifest.webmanifest`, icons, and service worker registration in `apps/web/app/layout.tsx` so the app installs on Android [NTF-05]
- [X] T089 [US5] Create `apps/web/app/(signed-in)/setup/page.tsx` with the steps: install the app, allow notifications, exempt Chrome from battery saving, check Do Not Disturb, receive a test message [NTF-05]
- [X] T090 [US5] Extend `apps/web/app/(signed-in)/settings/page.tsx` with a "Send test message" button and the warnings when no phone is connected or the last message did not arrive, worded "didn't arrive" [NTF-06]
- [X] T091 [US5] Implement `POST /api/push/test` in `apps/web/app/api/push/test/route.ts`: sends to every subscription, 200 with the count, 409 `{ reason: "no_phone" }` [NTF-05, NTF-06]

**Checkpoint**: All five stories work. Release 1 is complete except deployment and proof.

---

## Phase 8: Deploy and Prove

**Purpose**: Railway, the checks on the deployed app, and every release 1 acceptance scenario. Items marked (manual) need a person or a phone.

- [X] T092 [P] Write `apps/web/tests/a11y.spec.ts` (Playwright): every button on the dashboard, check-in, goals and settings pages is at least 44 by 44 pixels, and status, dots and buttons have accessible names; and the visible text on every page, seeded with a bad day, a slipping goal, an unanswered day, no goals, an invalid goal paste and a paste with an unknown field, contains none of the words streak, broken, failed, lost or missed [QLT-05, Constitution VII]
- [X] T093 [P] Audit logging: run the app through a full check-in and goal import with log capture, and assert no password, answer, note, goal text, key or notification address appears, in `apps/web/tests/logs.spec.ts` [QLT-11]
- [X] T094 Write `docs/railway.md` with the exact Railway dashboard settings for `web` and `worker`: build and start from the repo root with `pnpm --filter`, watch paths of the service folder and `/packages/**`, web as a single instance, and the variables each service needs (no per-service config file, see research.md Decision 13) [TEC-10]
- [X] T095 Add the migration pre-deploy step (set on `web` in `docs/railway.md`) so `pnpm db:migrate` runs once per release before `web` starts, and confirm a migration never breaks the version still running [TEC-11]
- [ ] T096 (manual) Create the one Railway environment, with its own database, password, `SESSION_SECRET` and VAPID keys, and set `DATABASE_URL`, `SESSION_SECRET`, `VAPID_*`, `APP_URL`. Set the password with the SQL command from "Setting or changing the password". Confirm `ALLOW_TEST_CLOCK` is not set [TEC-12, QLT-12]
- [X] T097 (manual) Deploy to Railway, then record in `specs/001-release-1-launch/research.md`: the Postgres version (15 or later), and which entry of the forwarded header holds the real client address; fix `clientAddress` in `apps/web/src/auth/rateLimit.ts` if it differs, and re-run T029 and T030 [QLT-13, TEC-12]
- [ ] T098 (manual) Run Chrome's Lighthouse in mobile mode with default settings against the Railway app for the dashboard and the check-in, and record that the main content shows within 2.5 seconds [QLT-04]
- [ ] T099 (manual) On the Android phone: finish `/setup`, receive the test message, and check a reminder arrives within five minutes of 11 PM after three hours with the screen off, and that a worker restart at 11 PM shows exactly one reminder [NTF-03, NTF-04, NTF-05]
- [ ] T100 Run every release 1 acceptance scenario in `docs/requirements.md` (including the three password scenarios and the status vectors and properties) on Railway for the real-time scenarios and the phone checks. The dated scenarios (for example 18 December 2026, 12:20 AM on the 21st, 11:30 PM) are proved by the automated specs with the clock seam. Tick each in `docs/requirements.md` or record it in `specs/001-release-1-launch/`, keep the guard test T040 green, and time a check-in of three goals on the phone, taps only, which must take under two minutes [SC-002, SC-009, Constitution V]
- [ ] T101 Run the walkthrough in `quickstart.md` from a clean checkout and fix anything that is out of date

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: starts at once. T001 to T003 first, then T004 to T009 in parallel.
- **Foundational (Phase 2)**: needs Phase 1. Rule tests T010 to T014 first, in parallel. Code T015 to T017 after them. Schema T018 and T019, then T020 to T022. T023 to T025 and T026 can run alongside. T027 closes the phase.
- **US1 (Phase 3)**: needs Phase 2. Nothing else depends on the password page, but every later page uses `requireSession()`, so US1 goes first.
- **US2 (Phase 4)**: needs US1 for the guard. T041 to T043 and T045 to T048 touch only `packages/goal-format` and can start as soon as Phase 1 ends.
- **US3 (Phase 5)**: needs US2 (a goal must exist) and Phase 2.
- **US4 (Phase 6)**: needs US3 for real answers; its tests use seeded data.
- **US5 (Phase 7)**: needs US2 and US3. The `packages/notifications` work (T075 to T076, T080 to T081) does not depend on the web pages.
- **Deploy and Prove (Phase 8)**: needs all stories. T092 and T093 can start once their pages exist.

### Within Each Story

Tests first and failing, then code, then the page, then the end-to-end spec.

### Parallel Opportunities

- Phase 1: T004 to T009.
- Phase 2: T010 to T014; T023 to T025 and T026.
- US2: T041 to T044.
- US3: T056 to T058.
- US5: T075 to T079.

## Parallel Example: Foundational rule tests

```bash
Task: "Write packages/core/src/status.vectors.test.ts (T010)"
Task: "Write packages/core/src/status.properties.test.ts (T011)"
Task: "Write packages/core/src/score.test.ts (T012)"
Task: "Write packages/core/src/dates.test.ts (T013)"
Task: "Write packages/core/src/days.test.ts (T014)"
```

## Implementation Strategy

### First usable cut

1. Phase 1 and Phase 2.
2. US1, then US2, then US3. After US3 the owner can add a goal and answer it, with no dashboard or reminder yet.
3. **Stop and validate**: answer a seeded goal, check the result line and the recalculation.
4. US4 for the dashboard, then US5 for the reminder.
5. Phase 8, then release 1 is done. Do not start release 2.

### Incremental delivery

Each story ends at a checkpoint where the earlier tests still pass. Commit after each task or logical group, with the requirement IDs in the message.

## Requirement coverage

Every release 1 requirement has at least one task. `/speckit-analyze` checks this.

| Area | IDs | Tasks |
| --- | --- | --- |
| Goals | GOAL-01 to 08 | T041 to T055 |
| Check-in | CHK-01 to 09, 11 | T056 to T066 (CHK-07 and CHK-08 also T021, T022) |
| Status | STA-01 to 06 | T010 to T012, T015 (STA-04 also T021, T022, T056; STA-05 T014, T017; STA-06 T070) |
| Dashboard | DSH-01 to 08 | T067 to T074 |
| Notifications | NTF-01 to 06 | T075 to T091 |
| Quality | QLT-01 to 05, 07, 08, 11 to 14 | QLT-01 to 03, 12 to 14: T028 to T040. QLT-02: T039. QLT-04: T098. QLT-05: T024, T064, T068, T092. QLT-07: T006, T041, T053. QLT-08: T079. QLT-11: T023, T084, T093 |
| Technical | TEC-01 to 12 | TEC-01: T001 to T009. TEC-02: T018, T019, T031, T069. TEC-03: T015 to T017. TEC-04: T043, T046, T048. TEC-05: T078, T085, T086. TEC-06: T076, T081, T087. TEC-07: T077, T082, T085. TEC-08: T013, T016. TEC-09: T021, T022, T062. TEC-10: T094. TEC-11: T019, T095. TEC-12: T096, T097 |

## Notes

- QLT-06 (backups) is skipped by the owner and has no task.
- The clock seam T026 lets the dated acceptance scenarios run in the web app (Constitution III).
- Constitution V (under two minutes, taps only) is checked by T059 and the timed run in T100.
- Nothing marked for releases 2 to 5 is built. Columns the requirements say to store from release 1 are created in T018 and left unused.
- No library outside `docs/tech-stack.md` and the three approved additions is added (T002).
