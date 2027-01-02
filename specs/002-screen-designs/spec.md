# Feature Specification: Screen Designs

**Feature Branch**: `002-screen-designs`
**Created**: 2027-01-02
**Status**: Draft
**Input**: User description: "I want to work on the screen designs" — the design canvas "Goal tracker UI" with eight phone screens: Dashboard, Nightly check-in, Check-in result, Goal page, Sign in, Add a goal, Goal preview and Settings.

`docs/requirements.md` is the source of truth. Where this spec and that file differ, that file wins, unless the owner decides otherwise in the Clarifications below and the file is then updated. This feature changes how release 1 screens look and read. It must not change what the app does: scoring, status, dates, reminders and stored data stay as they are. Anything marked for a later release stays out unless the Clarifications say otherwise.

## Clarifications

### Session 2027-01-02

- Q: The Goal page design shows the reason, identity line, obstacle plan, the questions and a four-week calendar, but DSH-10 (reason, identity, obstacle plan, questions, edit controls) is release 2 and DSH-11 (calendar) is release 4. What goes on the Goal page now? → A: The reason, identity line, obstacle plan and questions, read-only, with no edit controls. The four-week calendar is not built and stays in release 4. `docs/requirements.md` DSH-10 and DSH-11 are updated to say so.
- Q: The designs use one dark look. Requirements do not name a theme. Should the app be dark only, follow the phone's light or dark setting, or keep light only? → A: Dark only, exactly as designed.
- Q: The designs show "Off track" in orange. The status table in `docs/requirements.md` said red. Which colour does Off track use? → A: Orange, as designed. The status table in `docs/requirements.md` is updated. The icon and the word still carry the meaning.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The nightly check-in looks and feels like the design (Priority: P1)

The owner opens the reminder on their phone, answers each goal's questions with large Yes and No buttons, moves to the next goal, and then sees a result for every goal. The screens match the designs: a close button, "Goal 1 of 3" with a progress bar, the date, the goal's name, one card per question, a "Next goal" button, a link to answer yesterday instead, and a final "Today is answered" screen with one card per goal.

**Why this priority**: The check-in is the one screen used every day. It is also the one with the two-minute limit (release 1 SC-002), so a slower or less clear look would hurt the most.

**Independent Test**: Open the check-in with three goals due and answer all of them with taps only. The look matches the designs, every answer is saved as it is tapped, and the whole run takes under two minutes.

**Acceptance Scenarios**:

1. **Given** three goals are due, **When** the owner opens the check-in, **Then** it shows "Goal 1 of 3", a three-part progress bar with the first part filled, today's date, the goal name, and one card per question with a Yes and a No button.
2. **Given** a question has not been answered, **When** the screen opens, **Then** neither Yes nor No looks chosen. Only the owner's taps create an answer.
3. **Given** some questions on a goal are unanswered, **When** the owner looks at the main button, **Then** it is greyed and says how many are left to answer. **When** all are answered, **Then** it reads "Next goal" and is active.
4. **Given** every goal is answered, **When** the last "Next goal" is tapped, **Then** the result screen shows one card per goal with its score for the day, a status line, and the "Tomorrow's small step" line after a day that was not good.
5. **Given** the result screen is shown, **When** the owner taps Done, **Then** the dashboard opens.

---

### User Story 2 - The dashboard shows how each goal is doing at a glance (Priority: P1)

The owner opens the app and sees today's date, "Your goals", a prominent "Answer today" banner when today is open, and one card per goal with its name, "Day N of M", status badge with icon and word, days in status, the last 14 days as dots, and the way-back line for a goal that is slipping or off track. An "Add a goal" link and a settings button are always reachable, and the mark and name sit at the top.

**Why this priority**: The dashboard answers "how am I doing?" in five seconds (release 1 dashboard section). It is the home of the app.

**Independent Test**: With goals on track, slipping and off track, open the dashboard. Each card shows the right badge, dots and text, and the banner shows only when today has unanswered questions.

**Acceptance Scenarios**:

1. **Given** today is open and not fully answered, **When** the dashboard opens, **Then** the "Answer today" banner shows the number of goals and a short time estimate and opens the check-in.
2. **Given** a slipping or off-track goal, **When** its card shows, **Then** it says "Two good days in a row move this up."
3. **Given** there are no goals, **When** the dashboard opens, **Then** it shows how to add the first one.
4. **Given** the status colours, **When** the badge shows, **Then** the status is always given by colour, icon and word together, and the dots differ by shape as well as colour.
5. **Given** the owner taps a goal card, **When** the page is opening, **Then** a loading indicator shows at once.

---

### User Story 3 - Signing in, adding a goal and settings match the designs (Priority: P2)

The sign-in page shows the mark, the name, a one-line promise, a password field and a Sign in button with "This phone stays signed in for 90 days." The Add a goal page explains that a goal is planned in a chat with the goal planner and pasted here, with a large text box, a Preview button and a "Choose a .json file" button. The preview page shows the title, any warnings, the start and end dates and the days asked, with a note when a value is a default, the reason and the questions with the minimum marked, and an "Add goal" button. Settings shows the reminder state with a test message button and a way to set up again, how long this phone stays signed in, and a Sign out button.

**Why this priority**: These are used rarely but are the first things seen and the only way to add goals. They must look like the rest of the app but carry no daily time pressure.

**Independent Test**: Open each of the four screens and compare with the designs. Add a goal through the preview and check that the saved goal matches what the preview showed.

**Acceptance Scenarios**:

1. **Given** the owner is signed out, **When** the app opens, **Then** only the sign-in screen shows. With no password set, it shows "No password set" and nothing else.
2. **Given** pasted JSON has a field the app does not know, **When** the preview shows, **Then** a warning names the field and says it will be ignored.
3. **Given** pasted JSON has mistakes, **When** the preview is asked for, **Then** all mistakes are listed together in plain words and nothing can be added.
4. **Given** the preview shows a default value, **When** the owner reads it, **Then** it is marked as a default.
5. **Given** a goal is added, **When** it is saved, **Then** the owner is taken back to the dashboard and the goal is there.
6. **Given** the owner opens settings, **When** the reminder is set up, **Then** it says so, shows the reminder time, and offers Send test message and Set up again.

---

### User Story 4 - The goal page (Priority: P3)

Opening a goal shows its name, status, "Day N of M" with a thin progress bar and the end date, then the reason, identity line and obstacle plan, then the nightly questions with the minimum marked, and the Archive button with its confirmation. Nothing on the page can be edited.

**Why this priority**: It is reached from the dashboard but has no daily use.

**Independent Test**: Open a goal from the dashboard. The page shows its name, status, progress, reason, identity line, obstacle plan and questions, and archiving asks first.

**Acceptance Scenarios**:

1. **Given** a goal, **When** its page opens, **Then** it shows its name, status badge, days in status, "Day N of M", the end date, the reason, identity line and obstacle plan (each only if the goal has one), the questions with the minimum marked and any "Good answer: No" or weekday note, and an Archive button.
2. **Given** a goal has no reason, identity line or obstacle plan, **When** its page opens, **Then** those headings are left out.
3. **Given** the goal page is shown, **When** the owner looks for edit controls or a calendar, **Then** there are none.
4. **Given** Archive is tapped, **When** the confirmation is answered "Archive goal", **Then** the goal leaves the dashboard and its history is kept, as in GOAL-08.

---

### Edge Cases

- A goal title, question or reason that is very long must wrap and never push buttons off the screen or hide text.
- A screen with many goals (five or more) must scroll, with the "Answer today" banner still reachable at the top.
- A goal that has not started, is new, or has finished must keep the wording in DSH-08 and the release 1 dashboard details, in the new look.
- With the phone's larger text setting, every button stays at least 44 by 44 pixels and no text is cut off.
- A slow connection: a loading indicator shows straight away on every page change, never a blank screen.
- With notifications blocked, the check-in and dashboard work in full and settings says so in plain words (QLT-08).
- The words streak, broken, failed, lost and missed never appear in anything the owner reads (Constitution VII).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: All eight screens (dashboard, check-in, check-in result, goal page, sign in, add a goal, goal preview, settings) MUST match the layout, wording and order of the designs.
- **FR-002**: The app MUST use one consistent look across all screens: the same colours, type, spacing and corner shapes.
- **FR-003**: Every button and link the owner can tap MUST be at least 44 by 44 pixels, and all text MUST meet WCAG AA contrast against its background (QLT-05). Any colour in the designs that fails MUST be adjusted until it passes, keeping the intent of the design.
- **FR-004**: Status MUST always be shown by colour, icon and word together, and the 14-day dots MUST differ in shape as well as colour (DSH-02, DSH-03).
- **FR-005**: The check-in MUST start with every question unanswered and MUST save each answer the moment it is tapped (CHK-03). The owner's taps are the only source of answers (Constitution II).
- **FR-006**: The check-in MUST show which goal it is on ("Goal 1 of 3"), a progress bar, and how many questions are left on a goal before "Next goal" can be used.
- **FR-007**: The check-in result MUST show one card per goal with the day's score, the status line and whether the status changed, and "Tomorrow's small step" after a day that was not good (CHK-09).
- **FR-008**: The dashboard MUST show today's date, the "Answer today" banner only when today is open and not fully answered, one card per active goal in the order added, and quiet "Add a goal" and settings controls (DSH-01 to DSH-08).
- **FR-009**: Every page change MUST show a loading indicator straight away, and a signed-out visitor MUST still be redirected before any content is sent.
- **FR-010**: Saving a new goal MUST return the owner to the dashboard.
- **FR-011**: The add-a-goal page MUST accept pasted JSON or a chosen `.json` file, and its wording MUST point to the goal planner. The preview MUST show every value with defaults filled in and marked, the minimum question marked, and all warnings and errors (GOAL-01 to GOAL-05). The preview MUST NOT show fewer values than GOAL-05 requires, even where a design shows fewer.
- **FR-012**: The sign-in, add-a-goal, preview and settings screens MUST keep all existing behaviour: one password, the 90-day phone session, the five-wrong-tries limit, the duplicate-title and fifth-goal warnings, the test message, and the set-up-again path (QLT-01, GOAL-06, GOAL-07, NTF-05, NTF-06).
- **FR-013**: The goal page MUST show the goal's name, status, days in status, "Day N of M", end date, the reason, identity line and obstacle plan, the questions with the minimum marked, and the Archive action with its confirmation (GOAL-08, DSH-04, DSH-10). It MUST NOT offer editing and MUST NOT show a calendar of days (DSH-11 is release 4).
- **FR-014**: The app MUST use the dark look of the designs on every screen, whatever the phone's light or dark setting.
- **FR-015**: The Off track status MUST be orange, Slipping yellow and On track green, each with its own icon and the words "Off track", "Slipping" and "On track". Every status colour MUST meet AA contrast on the dark background.
- **FR-016**: No scoring, status, date, reminder or stored-data rule MAY change as a result of this feature. The existing automated tests for those rules MUST keep passing unchanged.
- **FR-017**: The app icon, notification badge, and the mark and name shown in the app MUST be the Goal Tracker logo already added.

### Key Entities

- **Screen**: One page of the app as the owner sees it. Each of the eight screens has a design and a set of states (for example the dashboard with goals, with none, with the banner shown or hidden).
- **Look**: The shared colours, type, spacing and shapes used on every screen, including the status colours and the dot shapes. It is dark only.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On a phone, the owner can answer three goals with taps only in under two minutes, as before this change.
- **SC-002**: In a Lighthouse mobile test with default settings, the dashboard and check-in still show their main content within 2.5 seconds (QLT-04).
- **SC-003**: An accessibility check of all eight screens finds no text below WCAG AA contrast and no tap target below 44 by 44 pixels.
- **SC-004**: After a page change, something visible (a loading indicator or the page) appears within 100 milliseconds on the owner's phone.
- **SC-005**: All existing automated tests for status, scoring, dates, goal import and reminders pass with no change to their expectations, and the page tests pass with updated screen text only where the designs changed wording.
- **SC-006**: Each of the eight screens is compared side by side with its design on the owner's phone and accepted by the owner.

## Assumptions

- The owner is the only user, on one Android or iPhone, in portrait. Desktop layouts are out of scope.
- The designs are the intended look. Where a design shows demonstration values (for example pre-filled answers, sample JSON, the date 2 January, "Release 1"), the screen shows real data instead and nothing is pre-answered.
- The web fonts in the designs may be used if they can be served from the app itself, without a new library. If not, a close system font is used.
- "Signed in until <date>" on the settings screen shows the end of the current 90-day session, which is shown for information only.
- The release label at the foot of the settings design is left out unless the owner asks for it.
- The design's preview shows fewer values than GOAL-05 requires. GOAL-05 wins, so the preview keeps showing every value, styled like the design.
- The goal planner skill already exists and the add-a-goal text points to it by name only.
- Anything marked for release 2 to 5 stays out of scope, except the read-only goal page content the owner chose in the Clarifications.
