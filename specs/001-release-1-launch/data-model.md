# Data Model: Release 1 – Launch

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md) | **Source**: "Data model" in `docs/requirements.md`

Only `packages/db` talks to the database (TEC-02). Answers are the source of truth. `goal_days` is derived and can be deleted and rebuilt at any time (Constitution IV).

Tables for releases 2 to 5 (`goal_pauses`, `daily_actions`, `connector_keys`, `connector_log`, `goal_results`) are not created in release 1. Columns the requirements say to store from release 1 (`morning_time`, `hide_titles`, `note`, `is_comeback`, `actions`, target fields) are created and left unused.

All ids are `uuid`. Calendar dates are `date` in the owner's time zone. Moments are `timestamptz` in UTC (TEC-08). "Fraction" values are stored as two integers, never as decimals (STA-03).

## users

One row, created by the first migration. Every other table leads back to it.

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid, PK | |
| password_hash | text, not null, default `''` | Empty until set in the database (QLT-14). Only a hash is accepted (QLT-12) |
| time_zone | text, not null, default `Asia/Kolkata` | Any standard zone later (release 2) |
| morning_time | time, not null, default `07:00` | Stored, unused in release 1 |
| evening_time | time, not null, default `23:00` | Used from release 1 |
| hide_titles | boolean, not null, default false | Stored, unused in release 1 |

Rules: exactly one row. The first migration also runs `CREATE EXTENSION IF NOT EXISTS pgcrypto`.

## push_subscriptions

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid, PK | |
| user_id | uuid, FK users | |
| endpoint | text, unique | Never logged (QLT-11) |
| keys | jsonb | The `p256dh` and `auth` values |
| last_success_at | timestamptz, null | Read by NTF-06 |
| last_failure_at | timestamptz, null | Read by NTF-06 |

Rules: removed when the push service reports it expired (404 or 410). "No phone connected" means no rows.

## goals

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid, PK | |
| user_id | uuid, FK users | |
| title | text, not null | 1 to 80 characters after trimming |
| why, identity, obstacle_plan | text, not null, default `''` | Up to 300 characters each |
| start_date | date, not null | |
| end_date | date, not null | After the start date, and not before today when added |
| tracking_start | date, not null | Later of `start_date` and the day added; next day if added after the evening time |
| active_days | text[], not null | At least one of `mon` to `sun`, no repeats |
| target_unit, target_start, target_goal | text, numeric, numeric; all null or all set | Stored, unused until release 4 |
| state | enum `active`, `completed`, `archived` | `completed` is not reachable in release 1 |
| sort_order | integer, not null | Order goals were added (DSH-01) |
| created_at | timestamptz, not null | |

Rules:
- Duplicate titles are checked in the app (GOAL-06), by title trimmed and compared ignoring case, among `active` goals. It is a confirmation, not a database constraint.
- `state` changes only `active` to `archived` in release 1, after a confirmation, and never back (GOAL-08 and its clarification).

## goal_imports

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid, PK | |
| goal_id | uuid, FK goals | |
| source | enum `paste`, `file`, `claude` | `claude` is unused until release 3 |
| raw_json | text | The text as received, shown only as plain text (QLT-07) |
| imported_at | timestamptz | |

## questions

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid, PK | |
| goal_id | uuid, FK goals | |
| text | text, not null | 1 to 200 characters |
| good_answer | enum `yes`, `no` | Default `yes` |
| is_minimum | boolean, not null | Exactly one `true` per goal and per period, on a question with no `weekdays` |
| weekdays | text[], null | Null means every active day. Otherwise within the goal's `active_days` |
| position | integer, not null | Order on the check-in screen |
| active_from | date, not null | Equals the goal's `tracking_start` in release 1 |
| active_to | date, null | Null while current. An edit (release 2) closes the old row and adds a new one |

Rules: 1 to 7 questions per goal. A question is **due** on a date if `active_from <= date`, `active_to` is null or `>= date`, and `weekdays` is null or contains that date's weekday.

## actions

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid, PK | |
| goal_id | uuid, FK goals | |
| text | text, not null | 1 to 200 characters |
| minutes | smallint, check in (10, 30, 60) | |
| position | integer | |
| last_offered_on | date, null | Unused until release 2 |
| removed_at | timestamptz, null | Unused until release 2 |

Rules: up to 30 per goal. Stored from release 1, used from release 2.

## check_ins

One per goal per date. Created on the first open or first tap.

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid, PK | |
| goal_id | uuid, FK goals | |
| date | date, not null | Unique with `goal_id` |
| is_comeback | boolean, not null, default false | False for every release 1 day |
| note | text, null | Unused until release 2 (CHK-10) |
| opened_at | timestamptz, null | |
| answered_at | timestamptz, null | Set when the day becomes an answered day |
| closed_at | timestamptz, null | Set when the day closes at the evening time on the next calendar day |

Lifecycle: open (from the date's midnight) → answered (every due question has an answer; answers can still be replaced) → closed (answers can no longer be added or changed). A day with no check-in row at closing time is a not-answered day.

## answers

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid, PK | |
| check_in_id | uuid, FK check_ins | |
| question_id | uuid, FK questions | Unique with `check_in_id` |
| value | boolean, not null | True for yes, false for no. No skip, no partial (CHK-02) |
| tapped_at | timestamptz, not null | The latest tap wins |

Rules: one per question per check-in. Written by an upsert on each tap (CHK-03). Refused when the check-in is closed. Never created by Claude, an import or a background job (Constitution II).

## goal_days (derived)

Rebuilt from answers, questions and the goal's dates. Deleting every row and rebuilding gives the same rows.

| Column | Type | Notes |
| --- | --- | --- |
| goal_id | uuid, FK goals | PK with `date` |
| date | date | Scheduled days only (STA-05) |
| outcome | enum `open`, `scored`, `not_answered` | |
| good_count | smallint, null | Good answers. Null when `not_answered` |
| due_count | smallint, not null | Due questions that day |
| left_out | boolean, not null | True for the first unanswered day in a run, which the status ignores |
| status | enum `on_track`, `slipping`, `off_track` | After this day |
| days_in_status | integer, null | Null shows "New" (STA-06) |

Rules:
- `outcome = open` for an open day that is not yet an answered day. An open day that is an answered day is `scored` (CHK-07).
- A day that closes partly answered is `scored`, with the unanswered due questions counted as not good (CHK-08). A day that closes with no answers is `not_answered`.
- Daily score is `good_count / due_count`, compared as `3 * good_count >= 2 * due_count` for a good day.
- Any answer change recalculates this goal from that date forward (STA-04).

## notifications

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid, PK | |
| user_id | uuid, FK users | |
| goal_id | uuid, null, FK goals | Empty for the combined evening reminder |
| kind | enum `evening` | Other kinds arrive in release 2 |
| date | date | The day the message is for. CHK-06 opens this date |
| due_at | timestamptz | The evening time on that date |
| claimed_at | timestamptz, null | Set before sending. A claim older than two minutes may be retried (TEC-07) |
| sent_at | timestamptz, null | Set after sending |
| wording | text | The text sent |
| result | enum `sent`, `expired`, `no_phone`, `error`, null | `expired` when more than 60 minutes late (NTF-03) |

Rules:
- Unique on `(user_id, goal_id, kind, date)` with nulls treated as equal, so the combined reminder is unique per date.
- Lifecycle: created → claimed → sent, or claimed → released after two minutes → claimed again, or created → expired.
- The warning in Settings (NTF-06) reads `result`, `push_subscriptions.last_failure_at` and the number of subscriptions. It never prints the internal value `error`; it says "didn't arrive".

## Relationships

```text
users 1─* push_subscriptions
users 1─* goals 1─* questions
                 1─* actions
                 1─* goal_imports
                 1─* check_ins 1─* answers *─1 questions
                 1─* goal_days            (derived from answers)
users 1─* notifications *─0..1 goals
```

## Derived values that are not stored

- **Day N of M**: counted from `start_date` to `end_date`, both included (DSH-04).
- **Dots** for the last 14 calendar days: from `goal_days` plus the goal's dates (DSH-03).
- **Whether a day is open**: from the date, the evening time and the time zone, in `packages/core`.
