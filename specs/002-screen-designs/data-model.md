# Data Model: Screen Designs

**Feature**: `002-screen-designs` | **Date**: 2027-01-02

No table, column, index or migration is added or changed. Everything below is a **read model**: data already stored, read and shaped for a screen.

## Reads added in `packages/db`

### `listCurrentQuestions(db, goalId)` → `CurrentQuestion[]`

The questions a goal asks now, in order. Used by the goal page (FR-013).

| Field | Meaning |
| --- | --- |
| `text` | The question |
| `goodAnswer` | `yes` or `no` |
| `isMinimum` | True for the minimum question |
| `weekdays` | Days it is asked, or `null` for every active day |

Rule: rows of `questions` for the goal with no `active_to`, ordered by `position`. (An edit closes the old row and adds a new one, so "no end date" means current.) Returns an empty list for a goal that does not exist.

### `pushHealth(db)` gains `lastSuccessAt`

Adds the latest `last_success_at` across subscriptions, or `null`. Used by Settings for the "last message" line (research.md, Decision 11). The existing fields `phones` and `didNotArrive` are unchanged.

## Read added in `packages/goal-format`

### `parseGoal` result gains `defaulted`

A list of the fields the goal did not give and that were filled in: any of `start_date`, `end_date`, `active_days`, `why`, `identity`, `obstacle_plan`. The preview marks each as "default" (research.md, Decision 8). Nothing is stored. It is computed from the same object the checks already read, and is covered by tests written first.

## Screen read models (no storage)

| Screen | Built from | Extra derived values |
| --- | --- | --- |
| Dashboard | `loadDashboard` rows (unchanged) and the check-in state | Today's heading ("Saturday, 2 January"); banner goal count and minutes (`estimate`) |
| Check-in | `getCheckInState` (unchanged) | "Goal N of M" from the order of goals due; "N left to answer" from unanswered question count |
| Check-in summary | The same finished-day results the page already builds | "You can change an answer until 11 PM tomorrow", built from the owner's evening time |
| Goal page | `getGoal`, `listCurrentQuestions`, the goal's dashboard row | Progress fraction from "Day N of M"; end date |
| Add a goal, preview | `checkGoalText` (unchanged) plus `defaulted` | `scoringStartText` from `trackingStart(startDate, now, zone, eveningTime)` |
| Settings | `pushHealth`, the verified session cookie, the owner's evening time | `sessionExpiry`, `lastMessageText`, reminder time |

## Pure helpers (`apps/web/src/format.ts`, `apps/web/src/auth/session.ts`)

All take the moment and the time zone as arguments and never read the clock (Constitution III).

| Function | Input | Output |
| --- | --- | --- |
| `estimate(questionCount)` | Questions still due | Whole minutes, at least 1 (5 seconds per question, rounded up) |
| `estimateText(minutes)` | Minutes | "about a minute" or "about N minutes" |
| `scoringStartText(firstDay, today)` | Two dates | "Scoring starts tonight." or "Scoring starts on 4 January." |
| `lastMessageText(at, now, zone)` | A moment or null | "today at 11:00 PM", "yesterday at 11:00 PM", "on 30 December at 11:00 PM", or null |
| `dateHeading(today)` | A date | "Saturday, 2 January" |
| `sessionExpiry(cookie)` | A cookie with a good signature | The expiry moment, or null |

## State

No new state transitions. Answers, days, statuses and notifications behave exactly as in release 1.
