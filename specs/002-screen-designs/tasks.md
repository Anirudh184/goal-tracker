---

description: "Task list for the screen designs"
---

# Tasks: Screen Designs

**Input**: Design documents from `/specs/002-screen-designs/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/screens.md, quickstart.md, `design/` (copy of the eight designs)

**Tests**: The four new pure helpers, the contrast tokens, the session expiry, `defaulted` and the two database reads are written test first and MUST fail before the code (Constitution X). Page tests are updated before the page they cover, in the same phase, because changed wording would otherwise fail existing specs. The release 1 rule tests (status, scoring, dates, import) are not edited. They MUST stay green.

**Organization**: Grouped by user story. The shared look (tokens, fonts, shared pieces, copy) is built first because every screen uses it.

**Owner decisions**: research.md A (estimate: 5 seconds per question, rounded up, at least a minute), B (scoring-start line from `trackingStart`) and C (keep CHK-09's result line after each goal) are built as proposed. The owner ran `/speckit-tasks` after the plan without changing them. Any objection at review changes T004, T010, T022 to T024 and T034 to T035 only.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1 check-in, US2 dashboard, US3 sign in, add a goal, preview and settings, US4 goal page
- Requirement IDs in brackets (FR and SC from `spec.md`, and the release 1 IDs GOAL, CHK, DSH, NTF, QLT) go in the commit message too
- Paths follow plan.md. Design files are in `specs/002-screen-designs/design/`. Screen wording and data are in `contracts/screens.md`

## Phase 1: Setup

**Purpose**: A known-good starting point

- [X] T001 On branch `002-screen-designs`, run `pnpm install`, `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm --filter @goal-tracker/web exec playwright test`, and confirm all pass before any change. Write the counts (unit tests and page specs) at the top of `specs/002-screen-designs/research.md` under "Baseline", so later runs can be compared
- [X] T002 [P] Add `specs/002-screen-designs/screens/` to `.gitignore` (the screenshots are for the owner's side-by-side check and are not committed) [SC-006]

---

## Phase 2: Foundational (Blocks All User Stories)

**Purpose**: The dark look, fonts, helpers, reads, shared pieces and all new wording. No story can start before this phase ends.

### Tests first (each MUST fail before its code)

- [X] T003 [P] In `apps/web/src/ui/tokens.test.ts` change the expected palette to the dark one in research.md, Decision 2, and add a second list `graphicPairs` (good dot, diamond, cross, ring, not-scheduled dash `#6B7483`, control border `#6B7483`, each against the card colour) with a floor of 3:1 next to the 4.5:1 text floor. Keep the test that `globals.css` holds every colour in both lists, and the 44-pixel check [FR-002, FR-003, FR-014, FR-015, QLT-05]
- [X] T004 [P] Create `apps/web/src/format.test.ts` for the pure helpers in data-model.md: `estimate(questionCount)` (0 to 12 questions gives 1, 13 gives 2, 24 gives 2, 25 gives 3), `estimateText` ("about a minute", "about 2 minutes"), `bannerText(goals, minutes)` ("3 goals · about a minute", "1 goal · about a minute"), `scoringStartText(firstDay, today)` ("Scoring starts tonight." or "Scoring starts on 4 January."), `lastMessageText(at, now, zone)` (today, yesterday, an older date, null), `dateHeading("2027-01-02")` ("Saturday, 2 January"), and `timeText("23:00")` ("11:00 PM") with a short form ("11 PM") [FR-008, research.md A and B]
- [X] T005 [P] In `apps/web/src/auth/session.test.ts` add tests for `sessionExpiry(cookie, now)`: a good cookie returns its expiry moment, a tampered signature, a malformed value and an expired cookie return null [FR-012]
- [X] T006 [P] In `packages/goal-format/src/parse.test.ts` add tests that `parseGoal` returns `defaulted`: an empty list for a goal with every field given, and for a minimal goal the list `start_date`, `end_date`, `active_days`, `why`, `identity`, `obstacle_plan` in that order [FR-011, GOAL-05]
- [X] T007 [P] In `packages/db/src/goals.test.ts` add tests for `listCurrentQuestions` (order by position, leaves out questions with an `active_to`, empty for an unknown or malformed id), and in `packages/db/src/subscriptions.test.ts` add tests that `pushHealth` returns `lastSuccessAt` (the latest success across phones, null with none) and leaves `phones` and `didNotArrive` unchanged [FR-013, research.md Decision 11]

### Implementation

- [X] T008 Update `apps/web/src/ui/tokens.ts` and `apps/web/app/globals.css` to the dark palette and make T003 pass: page, card, text, secondary, muted, chip, borders, button, and the three status colours with their tints; add `color-scheme: dark`, the font variables, and the body colours [FR-002, FR-014, FR-015]
- [X] T009 Update `apps/web/app/layout.tsx`: load Inter and Figtree (weight 700) with `next/font/google`, expose them as CSS variables used by `globals.css`, set the viewport theme colour and `colorScheme` to the page colour, and set the manifest `background_color` and `theme_color` in `apps/web/public/manifest.webmanifest` to `#0B0D10`. Keep the icon links from the last change [FR-002, FR-014]
- [X] T010 Implement `apps/web/src/format.ts` until T004 passes. It reads no clock; the moment and zone are arguments (Constitution III) [FR-008]
- [X] T011 Add `sessionExpiry` to `apps/web/src/auth/session.ts` until T005 passes. It verifies the signature like `verifySession` and returns only the expiry [FR-012]
- [X] T012 Add `defaulted` to the result of `parseGoal` in `packages/goal-format/src/parse.ts` and export its type from `packages/goal-format/src/index.ts`, until T006 passes [FR-011]
- [X] T013 Add `listCurrentQuestions` to `packages/db/src/goals.ts`, add `lastSuccessAt` to `pushHealth` in `packages/db/src/subscriptions.ts`, and export both from `packages/db/src/index.ts`, until T007 passes. No migration [FR-013]
- [X] T014 [P] Add every new string in `contracts/screens.md` to `apps/web/src/copy.ts`, grouped by screen: header and date heading; banner ("Answer today"); check-in ("Goal {n} of {m}", "Close check-in", "{n} left to answer", "Answer yesterday instead", "Today is answered", "You can change an answer until {time} tomorrow.", "Yesterday is answered"); sign in; add a goal; preview ("Check before adding", "Edit the JSON", "default", the warning line, "Add goal"); goal page ("Who I am", "If things get in the way", "Nightly questions", "Minimum", "Ends {date}"); settings ("This phone gets reminders", "Every night at {time}", "Last message arrived {when}.", "Set up again", "Signed in until {date}"). Keep every existing string that is still used. The kind-words test scans the file [FR-001, FR-016, Constitution VII]
- [X] T015 [P] Rebuild `apps/web/src/ui/Logo.tsx` as the design's mark: a rounded tile `#0F3D33` holding the mark in `#F3F7F4` with the amber dot, in two sizes (32 px beside the name, 64 px on sign in), plus the "Goal Tracker" name in Figtree [FR-017]
- [X] T016 [P] Create `apps/web/src/ui/Card.tsx`, `Button.tsx` (primary light, secondary outlined, disabled look, and a link version of each), `BackLink.tsx` and `PageHeader.tsx` from the design's values (16 px radius, 52 px primary height, 44 px minimum, 1 px `#6B7483` control borders). Every one is at least 44 by 44 pixels [FR-002, FR-003]
- [X] T017 [P] Restyle `apps/web/src/ui/StatusBadge.tsx` as a tinted pill with icon, word and "for N days" or "New" beside it, and update `apps/web/src/ui/statusBadge.test.tsx`. Colour, icon and word stay together [FR-004, DSH-02]
- [X] T018 [P] Restyle `apps/web/src/ui/Dots.tsx` to the designs' colours and shapes (circle, diamond, cross, ring, dash), spread across the card width, and update `apps/web/src/ui/dots.test.tsx`. Shapes and screen-reader text are unchanged [FR-004, DSH-03]
- [X] T019 [P] Restyle `apps/web/src/ui/Loading.tsx` on the new tokens and add one `loading.tsx` at the group level, `apps/web/app/(signed-in)/loading.tsx`, which covers the dashboard, check-in, add a goal, settings and setup, because one boundary does the same job as four. Keep `goals/[id]/loading.tsx`. It is a plain `div`, never a second `main` [FR-009, SC-004]

**Checkpoint**: Run `pnpm test`, `pnpm typecheck`, `pnpm lint` and `pnpm --filter @goal-tracker/web build`. The build proves the fonts load. The pages still work, now on the dark tokens with old layouts.

---

## Phase 3: User Story 1 - The nightly check-in looks and feels like the design (Priority: P1)

**Goal**: The check-in and its summary match the designs, with the behaviour of release 1 unchanged.

**Independent Test**: With three goals due, answer every question by tapping only. Every answer saves at once, the look matches `design/CheckIn.dc.html` and `design/CheckInDone.dc.html`, and the run takes under two minutes.

### Tests for User Story 1 (write first, MUST fail)

- [X] T020 [US1] Update `apps/web/tests/check-in.spec.ts`, `apps/web/tests/check-in-taps.spec.ts` and `apps/web/tests/support/goals.ts` for the new screens: "Goal 1 of 3" and a three-part progress bar; neither Yes nor No pressed at the start; the main button says "N left to answer" and is disabled until every question is answered, then "Next goal" (and "Done" on the last goal); the result card appears under the questions with the score, status line and "Tomorrow's small step" (CHK-09); the last screen shows "Today is answered", one card per goal and "Done" to `/`; "Answer yesterday instead" when yesterday is open. Keep the taps-only test and its two-minute check [FR-005, FR-006, FR-007, CHK-01 to CHK-09, SC-001]

### Implementation for User Story 1

- [X] T021 [US1] In `apps/web/app/(signed-in)/check-in/page.tsx` pass the goal's position and the number of goals due, the heading date text, and the owner's evening time to the screens, and render the summary when every goal is answered. Keep the date, goal and closed-day logic and `closeDueDays` as they are [FR-006, CHK-05, CHK-06]
- [X] T022 [US1] Restyle `apps/web/app/(signed-in)/check-in/GoalScreen.tsx` to `design/CheckIn.dc.html`: close button, "Goal N of M", progress bar, one card per question with the text as legend and 52 px Yes and No buttons (`aria-pressed`, nothing chosen at the start), the result card (CHK-09) after the day is answered, and the bottom button and quiet links from `contracts/screens.md`. Keep the tap queue, the save-at-once request, the closed-day and not-saved messages unchanged [FR-005, FR-006, FR-007, CHK-03]
- [X] T023 [US1] Create `apps/web/app/(signed-in)/check-in/CheckInSummary.tsx` for `design/CheckInDone.dc.html`: tick badge, "Today is answered" (or "Yesterday is answered"), "You can change an answer until {evening time} tomorrow.", one card per goal using `dayView` and `resultLine` as now, a "Change answers" quiet link on each card, and "Done". Replace the plain list in `page.tsx` with it [FR-007, CHK-09, CHK-10]
- [X] T024 [US1] Run `pnpm --filter @goal-tracker/web exec playwright test tests/check-in.spec.ts tests/check-in-taps.spec.ts tests/guard.spec.ts` and fix until green

**Checkpoint**: User Story 1 is complete and testable on its own.

---

## Phase 4: User Story 2 - The dashboard shows how each goal is doing at a glance (Priority: P1)

**Goal**: The dashboard matches `design/Main.dc.html`.

**Independent Test**: With goals on track, slipping and off track, each card shows the right badge, dots and text, and the "Answer today" banner shows only when today has unanswered questions.

### Tests for User Story 2 (write first, MUST fail)

- [X] T025 [US2] Update `apps/web/tests/dashboard.spec.ts`: the header with the mark, name and a settings button named "Settings"; the date heading and "Your goals"; the banner "Answer today" with "3 goals · about a minute" and its count changing as goals are answered; banner hidden when nothing is due; cards as articles with title link, "Day N of M", badge, "for N days", dots, way-back line; "Add a goal"; the empty state; not started, new and finished goals [FR-008, DSH-01 to DSH-08]

### Implementation for User Story 2

- [X] T026 [US2] In `apps/web/src/dashboard/loadDashboard.ts` return the number of goals due today with unanswered questions and the number of unanswered questions, next to `banner`, and keep the rest as is. Add a case to `apps/web/src/dashboard/row.test.ts` only if it holds row logic; the counts are covered by T025 [FR-008, DSH-05]
- [X] T027 [P] [US2] Create `apps/web/src/ui/AnswerBanner.tsx` (light card with "Answer today", `bannerText` and an arrow) and restyle `apps/web/src/ui/GoalRow.tsx` to the card in `design/Main.dc.html`, keeping the title as a client link and the article role [FR-008, FR-009, DSH-02 to DSH-06, DSH-08]
- [X] T028 [US2] Restyle `apps/web/app/(signed-in)/page.tsx`: header (logo tile, name, settings icon button), `dateHeading`, "Your goals", the banner, the cards, the empty state and the "Add a goal" link, all inside `main` so the accessibility spec sees them [FR-008, DSH-07]
- [X] T029 [US2] Run `pnpm --filter @goal-tracker/web exec playwright test tests/dashboard.spec.ts tests/a11y.spec.ts` and `pnpm test`, and fix until green

**Checkpoint**: User Stories 1 and 2 both work. The two daily screens are done.

---

## Phase 5: User Story 3 - Signing in, adding a goal and settings match the designs (Priority: P2)

**Goal**: The sign-in, add-a-goal, preview and settings screens match `design/SignIn.dc.html`, `AddGoal.dc.html`, `Preview.dc.html` and `Settings.dc.html`.

**Independent Test**: Open each screen and compare. Add a goal through the preview, and the saved goal matches what the preview showed and the owner lands on the dashboard.

### Tests for User Story 3 (write first, MUST fail)

- [X] T030 [US3] Update `apps/web/tests/auth.spec.ts` for the sign-in wording (logo, the promise line, "Password" label, "This phone stays signed in for 90 days.") and keep every sign-in rule test. Update `apps/web/tests/goals.spec.ts` for the add page (empty box labelled "Goal from Claude", "Choose a .json file"), the preview (warning box, "Starts", "Ends", "Asked on" with "default", the questions list, every GOAL-05 value, "Scoring starts tonight." and the "Scoring starts on …" case after the evening time and with a future start date), and saving returning to `/`. Update `apps/web/tests/notifications.spec.ts` for the settings page (reminder card, the time, the last-message line present and absent, "Signed in until", Sign out) [FR-010, FR-011, FR-012, GOAL-01 to GOAL-07, QLT-01, NTF-06]

### Implementation for User Story 3

- [X] T031 [P] [US3] Restyle `apps/web/app/login/page.tsx` and `apps/web/app/login/LoginForm.tsx`: 64 px logo tile, name, promise line, labelled field, button, note. Keep the no-password page ("No password set" only), every error message and the sign-in request as they are [FR-012, QLT-01, QLT-14]
- [X] T032 [P] [US3] Restyle `apps/web/app/(signed-in)/goals/new/page.tsx` and `GoalForm.tsx`: back link, heading and planner sentence, a text box that fills the height and starts empty, the note, the Preview button, the file button. Errors stay together above the button. Keep the preview and save requests, the duplicate and fifth-goal logic, and the return to `/` after saving [FR-010, FR-011, GOAL-01 to GOAL-07]
- [X] T033 [US3] In `apps/web/src/goals/check.ts` return `defaulted` (from T012) and `firstDay` (from `trackingStart` with the owner's time zone and evening time) next to the existing preview result, and add the two fields to the preview response in `specs/001-release-1-launch/contracts/http-endpoints.md`. The save path is unchanged [FR-011, research.md B]
- [X] T034 [US3] Restyle `apps/web/app/(signed-in)/goals/new/GoalPreview.tsx` to `design/Preview.dc.html`: warning box, Starts and Ends cards, "Asked on", reason, identity, obstacle plan, target, days, questions with the minimum chip and "Good answer: No", actions, the duplicate card with "Add it anyway", the focus warning, "Add goal" and the `scoringStartText` line. Every value GOAL-05 requires stays, each default marked "default". Text stays plain text (QLT-07) [FR-011, GOAL-05, GOAL-06, GOAL-07]
- [X] T035 [US3] Restyle `apps/web/app/(signed-in)/settings/page.tsx`, `SignOutButton.tsx` and `apps/web/src/ui/TestMessageButton.tsx` to `design/Settings.dc.html`. The page reads the session cookie for `sessionExpiry`, `pushHealth` for `lastSuccessAt`, and the owner's evening time. It shows the reminder card with its good, no-phone and did-not-arrive states, "Set up again" to `/setup`, the "This phone" card, and the footer logo without a release label. Every button keeps its behaviour [FR-012, NTF-05, NTF-06, QLT-08, QLT-02]
- [X] T036 [US3] Run `pnpm --filter @goal-tracker/web exec playwright test tests/auth.spec.ts tests/goals.spec.ts tests/notifications.spec.ts tests/guard.spec.ts` and fix until green

**Checkpoint**: User Stories 1 to 3 work. Every screen except the goal page matches its design.

---

## Phase 6: User Story 4 - The goal page (Priority: P3)

**Goal**: The goal page matches `design/Goal.dc.html`, read-only and without the calendar.

**Independent Test**: Open a goal from the dashboard. It shows name, status, progress, reason, identity, obstacle plan and questions, and archiving asks first.

### Tests for User Story 4 (write first, MUST fail)

- [X] T037 [US4] In `apps/web/tests/goals.spec.ts` add tests for the goal page: title, badge, "Day N of M", "Ends 18 March" and the progress bar; "Why", "Who I am" and "If things get in the way" shown only when set; the questions list with the "Minimum" chip, "Good answer: No" and weekday notes; no edit controls and no calendar on the page; an archived goal shows "Archived" and no buttons. Keep the archive confirmation test [FR-013, GOAL-08, DSH-04, DSH-10]

### Implementation for User Story 4

- [X] T038 [US4] Rebuild `apps/web/app/(signed-in)/goals/[id]/page.tsx`: back link, title, status badge, progress line and bar, the text card, the questions list from `listCurrentQuestions`, and Archive. The row data comes from `loadDashboard`'s rows (an archived goal has none, so it shows only its title and "Archived"). Keep `requireSession()` and `notFound()` [FR-013]
- [X] T039 [P] [US4] Restyle `apps/web/app/(signed-in)/goals/[id]/ArchiveButton.tsx` (secondary button, the confirmation card with "Archive goal" and "Keep it"). Keep the request and its wording [GOAL-08]
- [X] T040 [US4] Run `pnpm --filter @goal-tracker/web exec playwright test tests/goals.spec.ts tests/guard.spec.ts` and fix until green

**Checkpoint**: All four stories work.

---

## Phase 7: Polish and Proof

**Purpose**: The screens the designs leave out, the checks across all screens, and the owner's acceptance.

- [ ] T041 Restyle the setup page `apps/web/app/(signed-in)/setup/page.tsx` and `AllowNotifications.tsx`, the "No password set" page and the status messages ("That day has closed.", "Not saved…", "Nothing to answer today") on the new tokens and shared pieces, with no new content [FR-002, research.md Decision 12]
- [ ] T042 [P] Extend `apps/web/tests/a11y.spec.ts` to all eight screens and the setup page in their main states: tap targets at least 44 by 44, accessible names, no forbidden word, and a check that no request leaves the app's own address (no third-party font request) [FR-003, FR-009, SC-003, QLT-05, Constitution VII]
- [ ] T043 [P] Create `apps/web/tests/screens.spec.ts`, skipped unless `SCREENS=1`, that seeds goals, visits the eight screens at phone size (390 by 844) and saves one picture each to `specs/002-screen-designs/screens/`. Change `plan.md` and `quickstart.md` to name this spec in place of `scripts/screens.mjs` [SC-006]
- [ ] T044 Run the whole suite once: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm --filter @goal-tracker/web build`, `pnpm --filter @goal-tracker/web exec playwright test`, twice. Compare the counts with the baseline in T001: every release 1 rule test is unchanged and green, and only page specs show changed text [FR-016, SC-005]
- [ ] T045 (manual) Run `SCREENS=1 pnpm --filter @goal-tracker/web exec playwright test tests/screens.spec.ts`, then compare each picture with its file in `design/` and fix any difference in spacing, wording or colour that is not an intended change in `research.md` [FR-001, SC-006]
- [ ] T046 (manual) Deploy the web service to Railway (the worker does not change), then run Lighthouse in mobile mode with default settings on the dashboard and the check-in. Record the scores and that the main content shows within 2.5 seconds in `specs/002-screen-designs/research.md` under "Lighthouse" [SC-002, QLT-04]
- [ ] T047 (manual) On the phone: remove the installed app and add it again, then check the icon, the dark browser bar and splash, the loader on a slow connection, saving a goal landing on the dashboard, and a timed taps-only check-in of three goals that takes under two minutes. Record the time in `specs/002-screen-designs/research.md` [SC-001, SC-004, FR-009, FR-010, Constitution V]
- [ ] T048 (manual) The owner compares each of the eight screens with its design on the phone and accepts it. Record each as accepted, with any agreed difference, in `specs/002-screen-designs/research.md` under "Acceptance" [SC-006]

---

## Dependencies and Execution Order

### Phase dependencies

- **Phase 1 (Setup)** has no dependency.
- **Phase 2 (Foundational)** needs Phase 1 and blocks every story. Within it, tests T003 to T007 come before T008 to T013. T014 to T019 touch different files and can run together once T008 is done.
- **Phases 3 to 6 (stories)** need Phase 2. US1 and US2 are independent of each other and can go in parallel. US3 and US4 are independent of the others, except that US4 uses the badge, dots and rows from Phase 2 and `loadDashboard` from T026.
- **Phase 7 (Polish)** needs every story. T045 to T048 are manual and run in order.

### Within each story

Tests first and failing, then the page work, then the run task. `page.tsx` and its client component are edited in the order listed.

### Parallel opportunities

- T003 to T007 (five different test files).
- T014 to T019 (copy, logo, shared pieces, badge, dots, loader).
- T031 and T032 (sign in, add a goal).
- T042 and T043.

## Parallel Example: Phase 2 tests

```text
T003 tokens.test.ts        T004 format.test.ts        T005 session.test.ts
T006 parse.test.ts         T007 goals.test.ts and subscriptions.test.ts
```

## Implementation Strategy

1. Phase 1 and 2: the dark look works everywhere, even on old layouts. Stop and check the app still runs.
2. US1 then US2: the two screens used every day. The app is useful and matches the designs for the nightly routine. Stop and look at them on the phone.
3. US3, then US4.
4. Phase 7, then the owner's acceptance. Deploy only after the owner says so.

## Coverage

| Requirement | Tasks |
| --- | --- |
| FR-001, SC-006 | T045, T048 |
| FR-002 | T003, T008, T009, T016, T041 |
| FR-003, SC-003 | T003, T008, T016, T042 |
| FR-004 | T017, T018 |
| FR-005, FR-006, FR-007 | T020 to T024 |
| FR-008 | T004, T010, T025 to T029 |
| FR-009, SC-004 | T019, T027, T042, T047 |
| FR-010 | T030, T032, T047 |
| FR-011 | T006, T012, T030, T032 to T034 |
| FR-012 | T005, T011, T030, T031, T035 |
| FR-013 | T007, T013, T037 to T040 |
| FR-014, FR-015 | T003, T008, T009 |
| FR-016, SC-005 | T001, T044 |
| FR-017 | T015 |
| SC-001 | T020, T047 |
| SC-002 | T046 |
