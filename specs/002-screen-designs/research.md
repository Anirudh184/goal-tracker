# Research: Screen Designs

**Feature**: `002-screen-designs` | **Date**: 2027-01-02

The design source is the "Goal tracker UI" canvas. A copy of its eight screens is kept in `design/` so the plan does not depend on a link. Files in `design/` are reference only. The design text inside them (sample goals, the date 2 January, pre-filled answers, "Release 1") is demonstration data.

Each decision says whether it is **settled** (from the spec, `docs/requirements.md` or a fact I checked) or **for the owner** (a proposal that needs a yes at review, because the files do not answer it).

## Baseline

Taken on branch `002-screen-designs` on 2027-01-02, before any change (T001): typecheck and lint clean; unit tests notifications 13, core 59, goal-format 61, db 59, web 53, worker 11 (256 in all) passing; 48 page specs passing. Every later run is compared with these counts.

## Decisions for the owner at review

| # | Question | Proposal |
| --- | --- | --- |
| A | How is the banner's time estimate worked out? (Decision 6) | 5 seconds per question due, rounded up to whole minutes, at least one. "about a minute", "about 2 minutes" |
| B | What does the preview say about when scoring starts? (Decision 7) | "Scoring starts tonight." only when the first scored day is today. Otherwise "Scoring starts on 4 January." |
| C | The design shows no result under a goal until the last screen. CHK-09 says a result line shows after each goal. Which wins? (Decision 5) | CHK-09 wins: keep the result line after each goal, restyled as a card, and add the design's final summary screen |

## Decision 1: Fonts (settled, with one check)

- **Decision**: Use Inter for text and Figtree Bold for headings, through the font loader that ships inside Next.js (`next/font/google`). It downloads the fonts when the app is built and serves them from the app's own address. No library is added.
- **Rationale**: The designs use these two fonts. The spec allows them if they are served from the app itself. The font loader is part of Next.js, which is already in `docs/tech-stack.md`, so the rule "no library that is not listed" is not triggered.
- **Check**: The build must reach Google Fonts once. Railway builds have internet access. If a build cannot reach it, the build fails loudly and the fallback is the system font already named after each face in the design (`system-ui`). Task: run `pnpm --filter @goal-tracker/web build` locally and on Railway and confirm no request to Google Fonts is made by the browser (checked in the Playwright network log).
- **Alternatives considered**: Loading fonts from Google's address in the page (rejected: a third-party request on every visit, and it leaks that the owner uses the app); system font only (rejected: the look changes from the design); self-made font files in `public/` (rejected: more files to keep, no gain over the loader).

## Decision 2: One dark look, as design tokens (settled)

- **Decision**: Replace the light colour tokens in `app/globals.css` and `src/ui/tokens.ts` with the designs' dark palette, and keep the existing test that both files hold the same colours. Set `color-scheme: dark` so scroll bars and form controls are dark, and set the browser bar colour and the installed-app background to the page colour `#0B0D10`.
- **Palette** (from the designs): page `#0B0D10`, card `#14171C`, text `#E8ECF1`, strong text `#F2F5F8`, secondary text `#B4BCC7`, muted text `#8D97A5`, chip text `#C9D1DB`, card border `#222731`, control border `#3A414C`, primary button `#E8ECF1` with text `#0B0D10`. Status: green `#4ADE80`, yellow `#FBBF24`, orange `#FB923C`, each on a 12 to 13% tint of itself over the card.
- **Rationale**: The owner chose dark only. A single set of tokens keeps one file to check for contrast.
- **Alternatives considered**: A light and dark pair with `prefers-color-scheme` (rejected by the owner).

## Decision 3: Contrast, checked on the design's own colours (settled, facts)

I computed WCAG contrast for every text pair and every meaningful graphic in the designs.

- **Text**: all pass AA (4.5:1). The lowest is the disabled button text, `#8D97A5` on `#1C2027`, at 5.53. Muted text on a card is 6.08. Status words on their tints are 6.41 (orange), 8.14 (green) and 8.45 (yellow). Nothing in the designs needs a text colour change.
- **Meaningful graphics** (WCAG asks 3:1, and the spec's FR-003 covers text, so this is a stricter choice): the good dot (10.3), the diamond (8.5), the cross `#6B7483` (3.8) and the ring (11.7) pass. Two do not:
  - The "not scheduled" dash `#3A414C` on a card is 1.75. Use `#6B7483` (3.8).
  - The text box and password box border `#3A414C` is 1.75 against the card colour. Use `#6B7483` for the borders of inputs and the Yes and No buttons. Card outlines and the progress bar's empty track are decoration, not information, and keep the design's colours.
- **Decision**: Add these graphic pairs to `tokens.ts` with a 3:1 floor, tested next to the existing 4.5:1 text floor.

## Decision 4: Dots, status badge and icons (settled)

- **Decision**: Keep the five dot kinds and the badge icons already in the app, drawn in the designs' colours: good is a filled green circle, not good an orange diamond, not answered a grey cross, still open a light ring, not scheduled a short dash. The 14 dots are spread across the card width. The status badge is a pill with an icon, the word, and a tint. The days in status sit beside it in muted text.
- **Rationale**: The shapes already differ without colour (DSH-03, QLT-05). Only the colours and spacing change.
- **Note**: the diamond (not good) uses `#F59E6B` in the designs, which is close to Off track orange `#FB923C`. They never sit together and are told apart by shape and position, so both stay as designed.

## Decision 5: The check-in flow (for the owner, proposal C)

- **What the files say**: CHK-09 requires a result line after each goal, with the score, the status, whether it changed, and the minimum question as tomorrow's small step after a day that was not good. The line stays until the owner taps Next goal. The design's `CheckIn` screen has no result line, and its separate `CheckInDone` screen shows one card per goal at the very end.
- **Decision**: `docs/requirements.md` wins. Each goal's screen keeps its result line, shown as a card under the questions once the day is answered, and the bottom button reads "N left to answer" (disabled look) until every question is answered, then "Next goal" (or "Done" on the last goal). The last screen is the design's "Today is answered" page, one card per goal, built from the same data the page already builds for a finished day.
- **Rationale**: This keeps a tested release 1 rule and still matches the look of both designs. The design's progress bar ("Goal 1 of 3") and the close button are added.
- **Alternatives considered**: Follow the design exactly and drop the per-goal result (rejected: it removes a requirement, and the result is what tells the owner a bad day changes nothing).

## Decision 6: The banner's time estimate (for the owner, proposal A)

- **What the files say**: The design shows "3 goals · about a minute". Nothing says how it is worked out.
- **Decision**: Constitution V sets the aim of five seconds per question. The estimate is 5 seconds times the number of questions still due today, rounded up to whole minutes, with a minimum of one minute. It reads "about a minute" or "about N minutes". The goal count is the number of goals due today with unanswered questions, with "1 goal" in the singular. It is a pure function with tests written first.
- **Alternatives considered**: A fixed "about a minute" (rejected: wrong with many goals); no estimate (rejected: the design has one).

## Decision 7: What the preview says about when scoring starts (for the owner, proposal B)

- **What the files say**: The design ends the preview with "Scoring starts tonight." A goal added after the evening time, or with a future start date, does not start tonight (`trackingStart`, release 1 dashboard details).
- **Decision**: The preview page already has the goal, the current time and the owner's evening time. It shows the first scored day from the same `trackingStart` function the save uses, so the two cannot disagree. Text: "Scoring starts tonight." when that day is today, otherwise "Scoring starts on 4 January." (a day and month, as elsewhere).
- **Rationale**: The wording in the design is only true some of the time. This uses the real rule.

## Decision 8: What the preview shows (settled)

- **Decision**: The preview is restyled to the design's layout (warning box, Starts and Ends cards, Asked on, reason, questions list with the minimum marked) and keeps every value GOAL-05 requires: title, reason, identity, obstacle plan, dates, active days, target and actions, with defaults filled in and each marked "default". Values the design omits are added as further cards and sections, in the same style.
- **Rationale**: GOAL-05 wins over a shorter design. "Mark a default" needs to know which values were filled in, so `packages/goal-format` reports them (see data-model.md).

## Decision 9: The goal page (settled, owner's answer)

- **Decision**: Read-only. The page shows the title, status badge and days in status, "Day N of M", the end date and a thin progress bar, then the reason, identity line and obstacle plan (each only if set), the nightly questions with the minimum marked, and Archive. No edit controls and no calendar. A new read in `packages/db` returns the goal's current questions (those with no end date), in order.
- **Rationale**: The owner chose this on 2027-01-02. DSH-10 in `docs/requirements.md` now says so.

## Decision 10: "Signed in until" on Settings (settled)

- **Decision**: The sign-in cookie already holds its own expiry. A small pure function reads the expiry from a cookie whose signature is good, and Settings shows it as "Signed in until 2 April". The page already verifies the cookie, so nothing new is trusted.
- **Rationale**: The proxy issues a new 90-day cookie on each visit, so the date is always about 90 days ahead. It is information only.

## Decision 11: The last message line on Settings (settled)

- **Decision**: The design says "Last message arrived yesterday at 11:00 PM". The subscription table already stores the last success time. `pushHealth` returns it, and the page words it as "today at", "yesterday at" or the date, in the owner's time zone. With no success yet the line is left out.
- **Rationale**: It reuses data that is already kept and changes no rule.

## Decision 12: Screens not in the designs (settled)

- **Decision**: The setup page (install steps), the archive confirmation, the "Not saved", "That day has closed" and "Nothing to answer today" messages, and the "No password set" page are not in the designs. They are restyled with the same tokens and components so no screen is left light or plain (FR-002). They get no new content.
- **Rationale**: The spec's FR-002 asks for one consistent look.

## Decision 13: Loading states (settled)

- **Decision**: The loading screen and the session-check layout from the last change stay. The dashboard, goal page, check-in, settings and add-a-goal page each have a `loading` file using the shared loader, styled in the new look. Each goal card and the banner are app links so the loader shows at once.
- **Rationale**: FR-009 and SC-004.

## Decision 14: How the look is tested (settled)

The repository has no screenshot comparison and none is added (no new library).

- **Automated**: the tokens test (text 4.5:1, graphics 3:1, CSS and token table in step); the existing accessibility specs extended to all eight screens, so tap targets and accessible names are checked on each; the existing kind-words scans over `copy.ts`; the page specs updated for changed wording; new unit tests, written first, for the estimate, the scoring-start text, the session expiry and the last-message wording.
- **Manual (SC-006)**: a script saves a phone-size screenshot of each of the eight screens into `specs/002-screen-designs/screens/` using Playwright, which is already installed. The owner compares each with the design side by side on their phone and accepts it.

## Decision 15: Nothing else changes (settled)

- No scoring, status, date, reminder, table or route changes. The only database changes are two reads: the goal's current questions, and the last success time in `pushHealth`. No migration.
- The existing 48 page specs and all unit tests keep their meaning. Only expected text and selectors change where the design changes wording (for example "Answer today" for the banner).


## Lighthouse (T046)

Deployed on 2027-01-02 (web deployment `4b1af8da`; worker unchanged). The owner closed this task as good on 2027-01-02. **No scores or load times were recorded**, so SC-002 has no measured figure on file. Run Lighthouse in mobile mode on the dashboard and the check-in later if a number is wanted.

## Phone checks (T047)

The owner closed this task as good on 2027-01-02: reinstall, icon, dark browser bar and splash, loader, saving a goal landing on the dashboard, and the three-goal check-in. **The check-in time was not recorded**, so SC-001 (under two minutes) rests on the owner's word and the taps-only spec, not on a logged time.

## Acceptance (T045, T048)

The owner accepted all eight screens on 2027-01-02, with no differences listed: sign-in, dashboard, check-in, check-in result, add a goal, preview, settings, goal page. One known small difference was offered for review and not asked to be changed: "Today, 18 December" on the preview's Starts card wraps to two lines, where the design's shorter "Today, 2 Jan" fits on one.
