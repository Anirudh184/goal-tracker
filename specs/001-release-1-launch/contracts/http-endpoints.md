# Contract: pages and requests (release 1)

**Plan**: [../plan.md](../plan.md)

Every page and request below needs a signed-in session, except the password page and the health check (QLT-03). Without a session, a page redirects to `/login` and a request answers 401 with no body. While no password is set, every path except `/api/health` shows only "No password set" (QLT-14). Request and response bodies are JSON. Nothing in a body, cookie or endpoint is logged (QLT-11).

**Test clock.** When `ALLOW_TEST_CLOCK` is `true` (test runs only), a request header `x-test-now: <ISO instant>` sets the time the request sees. Otherwise the header is ignored. No endpoint sets it.

## Pages

| Path | Shows | Requirements |
| --- | --- | --- |
| `/login` | Password field. Or "No password set" and nothing else | QLT-01, QLT-13, QLT-14 |
| `/` | Dashboard: banner, one row per active goal, or how to add the first goal | DSH-01 to DSH-08 |
| `/check-in?date=YYYY-MM-DD&goal=<id>` | One goal's questions with Yes and No buttons, then its result line. Without `goal`, the first goal due that is not answered. Without `date`, today. A closed date shows a message and opens today | CHK-01 to CHK-06, CHK-09, CHK-11 |
| `/goals/new` | Paste box and file chooser, then errors or the read-only preview, then save | GOAL-01 to GOAL-07 |
| `/goals/[id]` | Archive button with a confirmation. No restore | GOAL-08 |
| `/settings` | Send test message, phone and last-message warnings, Sign out | NTF-06, QLT-02 |
| `/setup` | Install, allow notifications, battery saving, Do Not Disturb, test message | NTF-05 |

## Requests

### `POST /api/session`
Body `{ "password": string }`. 200 sets the session cookie. 401 for a wrong password. 429 with a `retryAfterSeconds` when the address is waiting (QLT-13). The message never says whether a password exists.

### `DELETE /api/session`
Signs out this phone (QLT-02). 204.

### `POST /api/goals/preview`
Body `{ "text": string }` (pasted text or file contents, at most 100 KB). 200 with `{ "ok": true, "goal": <normalised goal>, "warnings": [string], "duplicateOf": <goal id> | null, "activeGoalCount": number, "defaulted": [string], "today": "YYYY-MM-DD", "firstDay": "YYYY-MM-DD" }`, or `{ "ok": false, "errors": [{ "field": string, "message": string }], "warnings": [string] }`. Saves nothing (GOAL-03, GOAL-05). `duplicateOf` and `activeGoalCount` drive the confirmations in GOAL-06 and GOAL-07. `defaulted` names the fields the app filled in (`start_date`, `end_date`, `active_days`, `why`, `identity`, `obstacle_plan`), `today` is the owner's calendar date and `firstDay` is the first day that will be scored (added by feature 002, FR-011). Errors responses carry `today` too, and `firstDay: null`.

### `POST /api/goals`
Body `{ "text": string, "source": "paste" | "file", "confirmDuplicate": boolean }`. Runs the same checks as preview. 201 with the new goal, or 422 with the same `errors`, or 409 with `duplicateOf` when a duplicate title is not confirmed. Stores the goal, its questions, its actions and the raw text.

### `POST /api/goals/{id}/archive`
Body `{ "confirm": true }`. 204. One-way. 409 if already archived, 404 if there is no such goal, 400 without the confirmation.

### `PUT /api/check-ins/{goal}/{date}/answers/{question}`
Body `{ "value": boolean }`. Upserts one answer, then recalculates the goal from that date forward. 200 with `{ "score": { "good": number, "due": number }, "status": string, "previousStatus": string, "statusChanged": boolean, "dayIsAnswered": boolean, "nextStep": string | null }`. 409 `{ "closed": true }` when the day has closed. 404 when the goal or question is not due on that date. Idempotent, latest tap wins (CHK-03, CHK-04, CHK-07, STA-04).

### `GET /api/check-in?date=YYYY-MM-DD`
The goals due on that date with their due questions, saved answers and whether the date is open. Used by the check-in page.

### `POST /api/push/subscriptions`
Body is the browser's push subscription. 201. Replaces an existing one with the same endpoint.

### `POST /api/push/test`
Sends one test message to every subscribed phone (NTF-05, NTF-06). 200 with `{ "sent": number }`. 409 `{ "reason": "no_phone" }`.

### `GET /api/health`
No session needed. 200 `{ "ok": true }`. In release 1 it only confirms the web service and database answer. Worker checks come in release 5 (QLT-09).

## Service worker

`/sw.js` receives push messages and shows them using the payload's title and tag. A tap opens `/check-in?date=<date>` and focuses an open window if there is one (CHK-06). It sends no answers in release 1.
