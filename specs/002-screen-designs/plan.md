# Implementation Plan: Screen Designs

**Branch**: `002-screen-designs` | **Date**: 2027-01-02 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/002-screen-designs/spec.md`, the design copy in `design/`, `docs/requirements.md` and `docs/tech-stack.md`.

## Summary

Restyle all release 1 screens to the owner's dark designs and add the small pieces of information the designs show that the app did not yet give: the dashboard's date and time estimate, the read-only goal page content, the preview's "default" marks and scoring-start line, and the settings' sign-in expiry and last-message line. No scoring, status, date or reminder rule changes, no table changes, no new library, no new route.

Approach: keep the existing pages and data flow. Swap the colour tokens for the dark palette (one place, guarded by the existing tokens test, now with a 3:1 check for graphics), load the two fonts through the font loader inside Next.js, and rebuild the shared pieces (badge, dots, card, buttons, page header, logo, loader) once, then move each screen onto them. Four small pure helpers are written test-first. Two reads are added to `packages/db`. See [research.md](research.md) for the decisions, [data-model.md](data-model.md), [contracts/screens.md](contracts/screens.md) and [quickstart.md](quickstart.md).

Three points need the owner's yes at review (research.md, "Decisions for the owner"): the estimate rule, the scoring-start wording, and keeping CHK-09's per-goal result line.

## Technical Context

**Language/Version**: TypeScript in strict mode, Node 22, as in release 1 (TEC-01)
**Primary Dependencies**: Next.js App Router with its built-in font loader, React, Tailwind CSS, Drizzle (reads only). All already in `docs/tech-stack.md`. **No library is added**
**Storage**: Postgres through `packages/db`. Two added reads, no migration
**Testing**: Vitest (unit, written first for the four helpers and the tokens), Playwright at phone size for the eight screens, the existing kind-words scan
**Target Platform**: Railway web service, used as an installed web app on the owner's phone in portrait (Chrome on Android, and the iPhone)
**Project Type**: Web application. Only `apps/web`, `packages/db` and `packages/goal-format` change. `apps/worker`, `packages/core` and `packages/notifications` do not change
**Performance Goals**: Dashboard and check-in main content within 2.5 seconds in a mobile Lighthouse run (QLT-04). A loader or the page visible within 100 ms of a tap (SC-004). Fonts add no request to another site
**Constraints**: Text AA contrast 4.5:1 and meaningful graphics 3:1 (QLT-05). Tap targets at least 44 by 44 pixels. No forbidden words in any visible text (Constitution VII). Every sign-in rule and the 307 for signed-out visitors stay as they are
**Scale/Scope**: Eight designed screens plus four unlisted screens (setup, archive confirmation, "No password set", messages), for one owner

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

| Principle | How the plan meets it | Status |
| --- | --- | --- |
| I. One bad day is noise | Result and status copy is kept word for word from release 1. The new sign-in line "One bad day changes nothing." supports the rule. No screen colours a single bad day as failure: Off track is orange only when the status is Off track | Pass |
| II. Owner's answers are the only source of scores | The check-in starts every question unanswered. The design's pre-filled Yes and No are demonstration data and are not built. Only `PUT .../answers/{question}` writes answers | Pass |
| III. Same answers, same status | No change to `packages/core`. The scoring-start line calls the existing `trackingStart`. The new helpers take the moment as an argument and never read the clock | Pass |
| IV. Answers are never lost | The tap-to-save code in `GoalScreen` is kept. Only its markup and styles change, and the taps-only spec still runs | Pass |
| V. The night must be easy | Larger Yes and No buttons, "N left to answer", and a progress bar. The taps-only spec and the timed three-goal run (T100 of release 1, SC-001 here) check the two minutes | Pass |
| VI. The app never calls an AI service | No AI call and no AI SDK. The add-a-goal page only names the goal planner in text | Pass |
| VII. Kind words | All new text goes in `copy.ts`. The scan test covers it, and the a11y spec scans the visible text of all eight screens | Pass |
| VIII. Private by default | No route is added. The sign-in rules, the session-check layout and the route walk in `guard.spec.ts` stay. Fonts are served from the app, not a third party | Pass |
| IX. Small releases | The owner chose to show DSH-10's read-only parts now, and `docs/requirements.md` was changed first to say so. Edit controls and DSH-11's calendar are not built. See Complexity Tracking | Pass, justified |
| X. Test first for rules | No rule changes. Four new pure helpers and the contrast tokens get failing tests first | Pass |
| Technical boundaries: libraries | None added. The font loader is part of Next.js | Pass |
| Technical boundaries: logs and secrets | No new logging. The session expiry helper reads only the expiry field | Pass |

**After design**: the same table holds. No gate is open.

## Project Structure

### Documentation (this feature)

```text
specs/002-screen-designs/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── screens.md       # What each screen shows, its states and its data
├── design/              # Copy of the eight designs (reference only)
├── screens/             # Screenshots for the owner's side-by-side check (created while building)
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 output (/speckit-tasks, not created here)
```

### Source Code (repository root)

```text
apps/web/
├── app/
│   ├── globals.css                    # Dark tokens, font variables, color-scheme (FR-002, FR-014)
│   ├── layout.tsx                     # Fonts, theme colour
│   ├── login/                         # Sign in screen (FR-012)
│   └── (signed-in)/
│       ├── page.tsx, loading.tsx      # Dashboard, banner (FR-008, FR-009)
│       ├── check-in/                  # GoalScreen, summary (FR-005 to FR-007)
│       ├── goals/new/                 # Add a goal, preview (FR-011)
│       ├── goals/[id]/                # Goal page (FR-013)
│       ├── settings/                  # Settings
│       └── setup/                     # Restyled only (research.md, Decision 12)
├── public/manifest.webmanifest        # Background and theme colours
├── tests/screens.spec.ts              # Saves the eight screenshots when SCREENS=1 (research.md, Decision 14)
├── src/
│   ├── copy.ts                        # All new words
│   ├── format.ts                      # estimate, scoringStartText, lastMessageText, dateHeading (pure, tested first)
│   ├── auth/session.ts                # + sessionExpiry (pure, tested first)
│   ├── ui/                            # tokens, Logo, Card, Button, PageHeader, BackLink, StatusBadge, Dots, GoalRow, Loading
│   └── dashboard/, checkin/, goals/   # loaders adjusted to feed the new screens
└── tests/                             # a11y and page specs updated, screens.spec.ts added

packages/
├── db/src/goals.ts                    # + listCurrentQuestions
├── db/src/subscriptions.ts            # pushHealth gains lastSuccessAt
└── goal-format/src/parse.ts           # result gains `defaulted` (which fields were filled in)
```

**Structure Decision**: The release 1 layout, unchanged. Only the files above change. `packages/core`, `apps/worker`, `packages/notifications`, the migrations and the database schema do not.

## Build Order

Each stage ends with its tests passing.

1. **Tokens and fonts**: failing tokens test first (new palette, 3:1 graphics), then `globals.css`, `tokens.ts`, font loader, theme colour, manifest colours.
2. **Pure helpers, test first**: `estimate`, `scoringStartText`, `lastMessageText`, `dateHeading`, `sessionExpiry`, and `defaulted` in `goal-format`.
3. **Shared pieces**: Logo tile, Card, Button, PageHeader, BackLink, StatusBadge, Dots, Loading, with their unit tests updated.
4. **Dashboard**: banner, cards, header, empty state, loading. FR-008, FR-009.
5. **Check-in and summary**: progress bar, question cards, "N left", result card, summary screen. FR-005 to FR-007.
6. **Sign in, add a goal, preview, save returns to the list**: FR-010, FR-011, FR-012.
7. **Goal page** with `listCurrentQuestions`, and **Settings** with `sessionExpiry` and `lastSuccessAt`. FR-013.
8. **Setup page and the unlisted messages** on the new tokens.
9. **Prove**: the a11y spec over all eight screens, `tests/screens.spec.ts` screenshots, Lighthouse on the dashboard and check-in, the timed three-goal run, the owner's side-by-side check.

## Complexity Tracking

| Violation | Why needed | Simpler alternative rejected because |
| --- | --- | --- |
| DSH-10 (release 2) shown read-only in release 1 work | The owner chose it on 2027-01-02, and `docs/requirements.md` was updated first (Constitution: requirements change before work) | Leaving the goal page bare would leave one designed screen unbuilt, against the owner's decision. The edit controls and the calendar (DSH-11) stay unbuilt, so nothing is stubbed for a later release |

## Risks and checks

- **Font download at build time**: confirm the local and Railway builds pass, and that the browser makes no request to another site.
- **Contrast of graphics**: the design's control borders and the "not scheduled" dash fail 3:1 and are changed (research.md, Decision 3). Everything else passes.
- **Loading screens and sign-in**: the session-check layout from the last change must stay, or signed-out visitors get a 200 first. `guard.spec.ts` protects this.
- **Wording changes break page specs**: the banner, the check-in links and the settings text change. The specs are updated in the same task as the wording.
- **Three owner decisions** (research.md, A to C) must be confirmed before tasks are generated.
