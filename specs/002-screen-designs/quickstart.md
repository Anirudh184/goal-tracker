# Quickstart: Screen Designs

**Feature**: `002-screen-designs` | **Date**: 2027-01-02

How to check this feature once it is built. The release 1 quickstart (`specs/001-release-1-launch/quickstart.md`) still applies for setup.

## 1. Set up and run

```sh
pnpm install
pnpm build
pnpm dev            # web on http://localhost:3000, with the local database from the release 1 quickstart
```

## 2. Automated checks

```sh
pnpm typecheck
pnpm lint
pnpm test                                   # unit tests, including the new helpers and the tokens
pnpm --filter @goal-tracker/web build       # also proves the fonts load at build time
pnpm --filter @goal-tracker/web exec playwright test
```

Expected: everything passes. The tokens test reports text at 4.5:1 or better and graphics at 3:1 or better. The accessibility spec covers all eight screens. `guard.spec.ts` still shows signed-out visitors getting a 307.

## 3. Look at every screen

```sh
SCREENS=1 pnpm --filter @goal-tracker/web exec playwright test tests/screens.spec.ts   # saves one phone-size picture of each screen
```

The pictures go to `specs/002-screen-designs/screens/`. Open each next to the same file in `specs/002-screen-designs/design/` (or on the design canvas) and check:

| Screen | Look for |
| --- | --- |
| Dashboard | Date heading, banner with goal count and minutes, cards, dots across the width, "Add a goal" |
| Check-in | "Goal 1 of 3", progress bar, nothing chosen at the start, "N left to answer" then "Next goal", result card |
| Result | "Today is answered", one card per goal, "Done" |
| Goal page | Progress bar, reason, identity, plan, questions with the minimum chip, Archive |
| Sign in | Logo, promise line, label above the field |
| Add a goal | Empty text box, note, Preview, choose file |
| Preview | Warning, Starts, Ends and Asked on with "default", questions, "Scoring starts …" |
| Settings | Reminder card, last message line, "Signed in until", Sign out |

## 4. On the phone

1. Deploy, open the installed app, and check the browser bar and the splash are the dark colour. Remove the app and add it again if the old icon or colour stays.
2. Tap a goal card on a slow connection: the loader shows at once.
3. Answer three goals with taps only, timed: under two minutes (SC-001).
4. Add a goal from the goal planner: after saving you land on the dashboard.
5. Run Lighthouse in mobile mode on the dashboard and the check-in: main content within 2.5 seconds (SC-002).
6. Go through the screens and accept each one against its design (SC-006).
