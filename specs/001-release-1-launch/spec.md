# Feature Specification: Release 1 – Launch

**Feature Branch**: `001-release-1-launch`
**Created**: 2026-12-18
**Status**: Draft
**Input**: User description: "Build release 1 of the daily goal tracker described in docs/requirements.md. The single owner opens the app with a password, adds a goal by pasting JSON, previews it and saves it. Each evening a reminder arrives on the phone. The owner answers yes/no questions per goal, and the dashboard shows each goal's status, last 14 days and time elapsed. Yesterday can still be answered until the next evening. Include every requirement marked Release 1, using its ID, and the definitions in Terms. Out of scope: anything marked Release 2 to 5."

`docs/requirements.md` is the source of truth. Requirement IDs below are the IDs in that file. Where this spec and that file differ, that file wins. The TEC requirements (TEC-01 to TEC-12) and the data model are technical constraints for the plan, not part of this spec. QLT-06 (backups) is skipped by the owner and is not in release 1.

## Clarifications

### Session 2026-12-18

- Q: Can an archived goal be brought back in release 1? → A: No. Archiving is one-way in release 1, with no restore, and a confirmation is shown before archiving. Its data is kept.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Open the app only with the password (Priority: P1)

The owner opens the app on their phone and signs in with one password. No goal, answer or setting can be seen or changed without it. A phone stays signed in so the nightly check-in does not ask for the password again.

**Why this priority**: Everything else holds private goals and answers, so nothing else is safe to use until this works (Constitution VIII).

**Independent Test**: Open the app with no session and confirm only the password page appears and no data is returned. Sign in, confirm the app opens.

**Acceptance Scenarios**:

1. **Given** nobody is signed in, **When** any page or request for data is opened, **Then** no data is returned and the password page is shown.
2. **Given** the password is changed directly in the database, **When** the owner next uses the app, **Then** the new password works at once, the old one is refused, and every signed-in phone must sign in again.
3. **Given** five wrong passwords in a row from one network address, **When** a sixth try is made, **Then** it is refused for 15 minutes even if it is right, and a phone already signed in still works.
4. **Given** a new database with no password, **When** the app is opened, **Then** it shows "No password set" and offers no way to set one.
5. **Given** a phone was signed in and last used 89 days ago, **When** the owner opens the app, **Then** no password is asked for.

---

### User Story 2 - Add a goal by pasting JSON (Priority: P1)

The owner plans a goal in a chat with Claude, which gives a JSON goal. The owner pastes it (or picks a `.json` file), sees a read-only preview with every value and default filled in, and saves it. Mistakes are all listed together in plain words and nothing is saved until there are none.

**Why this priority**: With no goal there is nothing to answer, score or show.

**Independent Test**: Paste a valid goal, check the preview and save it, then paste an invalid one and check that all errors are listed and nothing is saved.

**Acceptance Scenarios**:

1. **Given** JSON without dates, **When** it is added on 18 December 2026, **Then** the end date is 18 March 2027 and the row shows "Day 1 of 91".
2. **Given** JSON with no title and a wrong date, **When** it is pasted, **Then** both errors are shown and nothing is saved.
3. **Given** JSON with a start date of 1 September 2026 and no end date, **When** it is added on 18 December 2026, **Then** the end date is 18 March 2027.
4. **Given** a goal that started on 1 December, **When** it is added on 18 December at 3 PM, **Then** the first scored day is 18 December and the row shows day 18.
5. **Given** a goal added at 11:30 PM, **Then** its first scheduled day is the next day.
6. **Given** JSON inside a Markdown code block with chat text before and after it, **When** it is pasted, **Then** it is accepted if it holds exactly one JSON object.
7. **Given** JSON with an unknown field, **When** it is pasted, **Then** the field is ignored and listed as a warning.
8. **Given** an active goal with the title "Read six books", **When** " read SIX books " is added, **Then** the app asks for confirmation before adding it.
9. **Given** four active goals, **When** a fifth is added, **Then** a warning about focus is shown and the goal is still added.
10. **Given** an active goal, **When** the owner chooses to archive it and confirms, **Then** it leaves the dashboard and notifications, its answers are kept, and no screen offers to restore it.

---

### User Story 3 - Answer the nightly check-in (Priority: P1)

Each night the owner answers yes or no for every question of each goal due that day, one goal per screen with large buttons. Each tap is saved at once. The owner can come back to answer or change answers while the day is open, including yesterday until the next evening time. After each goal a result line shows the score, the status, and whether it changed.

**Why this priority**: Answers are the only source of scores and status. This is the core loop of the app.

**Independent Test**: With one goal, answer all questions, check the result line and the saved answers, then change one answer and check that the score and status are recalculated.

**Acceptance Scenarios**:

1. **Given** a reminder for 20 December opened at 12:20 AM on the 21st, **Then** the answers are saved to 20 December.
2. **Given** 20 December is unanswered, **When** the evening time passes on the 21st, **Then** it closes as not answered and can no longer be changed.
3. **Given** 2 of 4 questions answered well and the rest untouched, **When** the day closes, **Then** its score is 2/4.
4. **Given** a goal finishes a check-in, **When** its result line is shown, **Then** it shows the score, the status and whether the status changed. If the day was not good, it also shows the minimum question as tomorrow's small step.
5. **Given** a day with no due goals, **When** the check-in is opened, **Then** it shows "Nothing to answer today".
6. **Given** the owner leaves the check-in halfway, **When** they return, **Then** every answer already tapped is kept.
7. **Given** both yesterday and today are open, **When** the check-in opens, **Then** today is shown first and yesterday is a quiet link, and older days are never offered.

---

### User Story 4 - See status on the dashboard (Priority: P2)

The home page answers "how am I doing?" in five seconds. Each active goal is one row with its status as colour, icon and word together, the days in that status, the last 14 days as dots of different shapes, and time elapsed ("Day 24 of 91"). A banner opens the check-in when today still needs answers. A slipping or off-track row says the way back.

**Why this priority**: It shows the owner the result of the answers, but the app still records answers without it.

**Independent Test**: Seed a goal with a known set of scores and check each row element against the status rules.

**Acceptance Scenarios**:

1. **Given** every test vector and property in "Status rules", **Then** the status function passes.
2. **Given** no goals, **When** the dashboard opens, **Then** it shows how to add the first goal.
3. **Given** a goal that starts on 4 January, **When** the dashboard is opened before then, **Then** it shows "Starts on 4 January". After its end date it shows "Finished on 18 March".
4. **Given** a slipping goal, **Then** its row says "Two good days in a row move this up."
5. **Given** today is open and not fully answered, **Then** a banner opens the check-in.
6. **Given** a status, **Then** it is shown by colour, icon and word together, and the time-elapsed text is visually separate from it.

---

### User Story 5 - Get an evening reminder on the phone (Priority: P2)

At the evening time a reminder arrives on the owner's Android phone, covering every goal due today that is not yet answered. Nothing is sent if all are answered. Opening it goes to the check-in for the day it was sent for. A setup walk-through gets notifications working, and Settings lets the owner send a test message.

**Why this priority**: The check-in only works as a habit if something prompts it. The check-in itself works fully without notifications, so this is not needed for the core loop.

**Independent Test**: Run setup, send a test message, then check one reminder arrives at the evening time for an unanswered goal and none when all are answered.

**Acceptance Scenarios**:

1. **Given** every goal is answered by 9 PM, **Then** no reminder is sent.
2. **Given** the message sender restarts at 11 PM, **Then** the phone shows exactly one reminder.
3. **Given** the phone's screen has been off for three hours, **Then** the reminder arrives within five minutes of 11 PM.
4. **Given** the evening time arrives, **Then** the previous day is closed and scores are updated before any message is sent.
5. **Given** the last message did not arrive or no phone is connected, **When** Settings is opened, **Then** a warning says so, using "didn't arrive" and never "failed".
6. **Given** the owner taps a reminder, **Then** the check-in for the date the reminder was sent for opens.
6. **Given** notifications are off or not working, **Then** the check-in still works fully.

---

### Edge Cases

- A goal is added after the evening time, so its first scheduled day is the next day.
- A day closes with only some questions answered: the unanswered due questions count as not good.
- A day closes with no answers at all: it is "not answered". The first one in a row is left out of the status, and any further ones in a row count as score 0.
- A reminder is opened after its day has closed: the app says so and opens today.
- Days outside the goal's active days, or outside its start and end dates, are ignored and neither help nor interrupt a run.
- Changing an old answer while its day is still open recalculates the goal's scores and status from that date forward.
- The goal JSON is over 100 KB, holds markup or script text, or has more than one JSON object: it is refused or shown as plain text only.
- The goal JSON has more than one error: all are shown together.
- The message sender is down for a while: a message up to 60 minutes late is still sent, an older one is dropped, and the phone never shows the same message twice.
- A phone is signed in when the password is changed in the database: it must sign in again.

## Requirements *(mandatory)*

### Terms

These words have one meaning everywhere (from "Terms" in `docs/requirements.md`).

- **Evening time**: when the nightly reminder is sent and the previous day closes. 11:00 PM by default.
- **Tracking start**: the later of the goal's start date and the day it was added. If it is added after the evening time, the next day.
- **Scheduled day**: a date from tracking start to the end date, both included, that is an active weekday. (Pausing arrives in release 2.)
- **Open day**: a scheduled day from its midnight until the evening time on the next calendar day. Then it closes.
- **Good answer**: the answer a question defines as good, either yes or no.
- **Minimum question**: the one question per goal that is the smallest version that still counts.
- **Answered day**: every question due that day has an answer.
- **Unanswered day**: a scheduled day that closed with no answers at all.
- **Daily score**: the share of that day's due questions with a good answer, from 0 to 1.
- **Good day**: a day with a daily score of two-thirds or more.

Comeback days (Terms and BAD) are release 2 and not built here.

### Functional Requirements

**Goals**

- **GOAL-01**: A goal can be added by pasting JSON or choosing a `.json` file.
- **GOAL-02**: JSON inside a Markdown code block, or with chat text before and after it, is accepted if it contains exactly one JSON object.
- **GOAL-03**: All errors are shown together. Each names the field and says what is wrong in plain words. Nothing is saved until there are none.
- **GOAL-04**: Unknown fields are ignored and listed as a warning.
- **GOAL-05**: Before saving, a read-only preview shows every value with defaults filled in and the minimum question marked.
- **GOAL-06**: If an active goal has the same title, compared after trimming and ignoring case, the app asks for confirmation before adding another.
- **GOAL-07**: Adding a fifth active goal, or any later one, shows a warning about focus but is allowed.
- **GOAL-03** also: every text field is trimmed before it is checked and saved, so a value that is only spaces counts as empty.
- **GOAL-08**: A goal can be archived. It leaves the dashboard and notifications, and its history is kept. The app asks for confirmation before archiving. Archiving is one-way in release 1: there is no restore.

The goal format (fields, defaults and valid values, including the default end date counted from the later of the start date and today) is the one in "Goal format" of `docs/requirements.md`. The goal's actions and result target are stored with the goal from release 1 but are not used until later releases.

**Nightly check-in**

- **CHK-01**: Each goal due that day gets one screen with its questions and large Yes and No buttons. Finishing one goal opens the next.
- **CHK-02**: Answers are yes or no only. There is no skip or partial answer.
- **CHK-03**: Each tap is saved at once. Leaving halfway keeps every answer given.
- **CHK-04**: A day can be answered and changed at any time while it is open, including before the reminder.
- **CHK-05**: When yesterday and today are both open, today is shown first and yesterday is a quiet link. Older days are never offered.
- **CHK-06**: Opening a reminder goes to the date it was sent for, even after midnight. If that day has closed, the app says so and opens today.
- **CHK-07**: A day is scored as soon as it is an answered day, and again after any change.
- **CHK-08**: When a day closes partly answered, its remaining due questions count as not good.
- **CHK-09**: After each goal, a result line shows the score, the status and whether the status changed. If it was not a good day, it also shows the minimum question as tomorrow's small step.
- **CHK-11**: A day with no due goals shows "Nothing to answer today" and sends no reminder.

**Status**

- **STA-01**: Status follows the algorithm in "Status rules" exactly.
- **STA-02**: The daily score is good answers divided by due questions, all counted equally.
- **STA-03**: Comparisons with one-third and two-thirds are exact, so 2 of 3 is a good day. Percentages are rounded only for display.
- **STA-04**: Any change to an answer recalculates the goal from that date forward.
- **STA-05**: Days that are not scheduled are ignored. They neither help nor interrupt a run.
- **STA-06**: "Days in status" counts scheduled days from the one that set the status to the latest scored or closed day, both included. The starting On track status counts from the first scored or closed day, which shows 1. Before that day it shows "New".

**Dashboard**

- **DSH-01**: One row per active goal sits at the top of the page, in the order the goals were added.
- **DSH-02**: Each row shows the status as colour, icon and word together, and the days in status, such as "On track for 12 days".
- **DSH-03**: Each row shows the last 14 calendar days as dots: good, not good, not answered, still open, or not scheduled. The dots differ in shape as well as colour. A day that is open and already an answered day shows good or not good. "Still open" means open and not yet an answered day.
- **DSH-04**: Each row shows time elapsed as "Day 24 of 91", counted from the goal's start date with both ends included, and visually separate from status.
- **DSH-05**: A banner opens the check-in when today is open and not fully answered.
- **DSH-06**: A slipping or off-track row says the way back: "Two good days in a row move this up."
- **DSH-07**: With no goals, the page shows how to add the first one.
- **DSH-08**: A goal that has not started shows "Starts on 4 January", and one past its end date shows "Finished on 18 March".

**Notifications**

- **NTF-01**: The evening reminder is sent at the evening time, covering every goal due today that is not yet answered. If all are answered, nothing is sent.
- **NTF-02**: At the evening time, the previous day is closed and scores are updated before any message is sent.
- **NTF-03**: Messages are sent within one minute of their due time. If sending was down, a message up to 60 minutes late is still sent and an older one is dropped.
- **NTF-04**: The phone never shows the same message twice. If sending is interrupted, it is retried and replaces the earlier copy.
- **NTF-05**: Setup walks through installing the app, allowing notifications, exempting Chrome from battery saving, checking Do Not Disturb, and receiving a test message.
- **NTF-06**: Settings has a "Send test message" button and warns when no phone is connected or the last message did not arrive. The warning says "didn't arrive", never "failed".

In release 1, tapping the evening reminder opens the check-in as set out in CHK-06.

**Quality**

- **QLT-01**: The app opens with one password and no user name. There is no sign-up, "forgot password" link or change-password screen.
- **QLT-02**: A phone stays signed in for 90 days from last use, so the nightly check-in does not ask for the password. Settings has a "Sign out" button.
- **QLT-03**: Every page and request that reads or changes data needs a signed-in session, apart from the password page and the health check.
- **QLT-04**: The dashboard and check-in show their main content within 2.5 seconds in a mobile page-speed test with default settings.
- **QLT-05**: Buttons are at least 44 by 44 pixels, text meets WCAG AA contrast, and status, dots and buttons have text for screen readers.
- **QLT-07**: Imported text is shown as plain text, never run as code or HTML. Input over 100 KB is refused.
- **QLT-08**: The check-in works fully when notifications are off or failing.
- **QLT-11**: Logs never contain the password, answers, notes, goal text, keys or notification addresses.
- **QLT-12**: The password is stored only in a form that cannot be reversed, and is set or changed directly in the database. A change works at once, without a restart, and signs out every phone and browser.
- **QLT-13**: After five wrong passwords in 15 minutes from one network address, that address must wait 15 minutes. Phones already signed in are not affected.
- **QLT-14**: Until a password is set in the database, the app shows "No password set" and nothing else. A visitor can never set the first password.

### Key Entities *(include if feature involves data)*

- **Owner**: the one person using the app. Has a password, a time zone and an evening time.
- **Phone connection**: a phone that can receive messages, with the time of its last success and last problem.
- **Goal**: a title, why, identity line, obstacle plan, start and end dates, tracking start, active weekdays, optional result target, and a state (active, completed or archived).
- **Question**: belongs to a goal, with its text, which answer is good, whether it is the minimum, its weekdays, and the dates it applied from and to.
- **Action**: a small step stored with the goal. Stored in release 1 and not used until later.
- **Check-in**: one per goal per date. Holds when it was opened, answered and closed.
- **Answer**: the owner's yes or no to one question in one check-in, with the time it was tapped.
- **Day result**: derived from answers and rebuildable at any time. Whether the day is open, scored or not answered, with its score, status and days in status.
- **Message**: one reminder due at a set time, with whether it was sent and the result.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A valid pasted goal is saved after one preview step, and an invalid one shows every mistake in a single list with nothing saved.
- **SC-002**: A check-in for three goals takes under two minutes using taps only, with no typing needed on any check-in screen (Constitution V). It is measured by a timed run on the phone, from opening the check-in to the last answer.
- **SC-003**: Every test vector and property in "Status rules" produces the stated status on every day, with no exceptions.
- **SC-004**: After a single bad day that follows good days, no screen or message treats the goal as failing: its status stays On track.
- **SC-005**: The dashboard and check-in show their main content within 2.5 seconds on a mobile page-speed test.
- **SC-006**: The evening reminder is sent within one minute of the evening time, and reaches the phone within five minutes of it when the phone's screen has been off for three hours. The phone never shows the same reminder twice.
- **SC-007**: With nobody signed in, 100% of requests for data return no data.
- **SC-008**: After 30 days of use, at least 25 of 30 nights are answered and the median check-in is under two minutes.
- **SC-009**: Every release 1 acceptance scenario in `docs/requirements.md` passes.

## Assumptions

- The owner uses Chrome on one Android phone and has the app installed on the home screen. iPhone and app store apps are out of scope for version 1.
- The owner's time zone is Asia/Kolkata, as the default in `docs/requirements.md`. Changing it is release 2.
- The evening time is 11:00 PM in release 1. Changing it and the morning message are release 2.
- Goals are planned outside the app, in a chat with Claude, and arrive as JSON. In release 1 they are only pasted or chosen as a file. Claude connecting directly is release 3.
- Out of scope for release 1: editing goals, pausing, deleting, restoring archived goals, notes, comeback days, morning messages, privacy setting for titles, Claude connection, today's action, result numbers, offline answers, goal export or end-of-goal handling, and the outside uptime check (everything marked Release 2 to 5).
- Backups are skipped by the owner (QLT-06).
- Constitution rules in `.specify/memory/constitution.md` apply, including no use of the words streak, broken, failed, lost or missed in anything the app shows.
