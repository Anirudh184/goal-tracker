# Screen Contracts: Screen Designs

**Feature**: `002-screen-designs` | **Date**: 2027-01-02

What each screen must show, in which states, and where its data comes from. The pictures are in `../design/`. Wording here is the wording to use. Where a value is marked **(data)**, the screen shows the real value, never the design's sample. No HTTP endpoint is added or changed: the screens use the routes in `specs/001-release-1-launch/contracts/http-endpoints.md` as they are.

## Shared rules (every screen)

- Dark page `#0B0D10`. One column, at most 36 rem wide, centred. Page padding 16 px. Cards have a 16 px radius.
- Headings in Figtree Bold, body in Inter. Buttons and links at least 44 by 44 px. Primary buttons are 52 px high, light on dark. Secondary buttons have a 1 px border.
- The back link reads "Your goals" (or "Edit the JSON" on the preview), 44 px high, with an arrow.
- A loader shows straight away on any page change (`Loading…` with a small spinner, still when motion is reduced).
- Status is always icon, word and colour together. Dots always differ by shape.
- No words from the forbidden list. Unanswered days say "not answered".

## 1. Dashboard (`/`)

| Part | Content |
| --- | --- |
| Header | Logo tile with the mark, "Goal Tracker", and a settings button (icon only, labelled "Settings") |
| Heading | Date **(data)**, for example "Saturday, 2 January", then "Your goals" |
| Banner | Only when today is open and some goal due today has unanswered questions (DSH-05). "Answer today", then "3 goals · about a minute" **(data)**. Opens `/check-in` |
| Card, one per active goal in the order added | Title as the link, "Day N of M" **(data)**, status badge and "for N days" (or "New"), the last 14 days as dots spread across the card, and "Two good days in a row move this up." for Slipping and Off track. A goal not started shows "Starts on 4 January", a finished one "Finished on 18 March" in place of "Day N of M" |
| Footer link | "Add a goal" with a plus icon |
| Empty | "No goals yet", how to add one, and "Add your first goal" |

Data: `loadDashboard` (unchanged) plus `dateHeading` and `estimate`. States: with goals; none; banner shown or hidden; goal not started; finished; new.

## 2. Nightly check-in (`/check-in`)

| Part | Content |
| --- | --- |
| Top row | Close button (labelled "Close check-in", to `/`), "Goal 1 of 3" **(data)** |
| Progress | One segment per goal due, filled up to and including the current goal |
| Heading | "Today · Saturday" **(data)** (or "Yesterday, 20 December"), then the goal title |
| Questions | One card per question: the text, then Yes and No buttons, 52 px high. Nothing is chosen until tapped. A tap saves at once. The chosen button is light on dark and announces as pressed |
| Result card | Appears under the questions once the day is answered (CHK-09): the score ("3 of 4 today."), the status line, and "Tomorrow's small step: …" after a day that was not good |
| Main button | Disabled look and "2 left to answer" until every question is answered. Then "Next goal", or "Done" on the last goal |
| Quiet link | "Answer yesterday instead" when yesterday is also open (CHK-05). "Back to today" on a past day |
| Messages | "That day has closed." with "Open today". "Not saved. Check your connection and tap again." |

Data: `getCheckInState`, `dayView`, `resultLine` (unchanged). States: unanswered; partly answered; answered; last goal; yesterday; closed day; not saved.

## 3. Check-in result (`/check-in` after the last goal)

| Part | Content |
| --- | --- |
| Heading | A green tick badge, "Today is answered", and "You can change an answer until 11 PM tomorrow." **(data: the owner's evening time)** |
| Cards | One per goal: title, score ("3 of 4 today"), a coloured dot and the status line ("Still on track.", "Moved up to slipping."), and "Tomorrow's small step: …" when it applies |
| Button | "Done" to `/` |
| Yesterday | For yesterday the heading is "Yesterday is answered" and the lines use the date, as `resultLine` does now |

Each card can be opened to change answers, as "Change answers" does now, as a quiet link on the card.

## 4. Goal page (`/goals/[id]`)

| Part | Content |
| --- | --- |
| Top | Back link "Your goals", title, status badge and "for N days" |
| Progress | "Day N of M" on the left, "Ends 18 March" on the right **(data)**, and a thin bar filled to N of M |
| Card | "Why", "Who I am" (the identity line) and "If things get in the way" (the obstacle plan), each only when the goal has one |
| Questions | "Nightly questions" as a list. The minimum has a "Minimum" chip. A question whose good answer is No says "Good answer: No". A question with its own days lists them ("Mon, Wed, Fri") |
| Archive | "Archive goal" secondary button, then the existing confirmation ("Archive "<title>"? …", "Archive goal", "Keep it") |
| Archived goal | "Archived", with no buttons |

No edit controls and no calendar. Data: `getGoal`, `listCurrentQuestions`, the goal's dashboard row.

## 5. Sign in (`/login`)

Logo tile and "Goal Tracker", the line "A few questions each night. One bad day changes nothing.", a "Password" field with a visible label, a "Sign in" button, and "This phone stays signed in for 90 days." Errors use the existing wording: "That password isn't right.", the wait message, and the connection message, each shown under the button. With no password set the page shows only "No password set". The sign-in rules are unchanged.

## 6. Add a goal (`/goals/new`)

Back link, "Add a goal", "Plan it in a Claude chat with the goal planner, then paste what it gives you.", a labelled text box "Goal from Claude" that fills the height, the note "Chat text around it is fine. Only the goal is read.", a "Preview" button, and "Choose a .json file". The text box starts empty. Errors are listed together above the button in a card, each naming the field (GOAL-03).

## 7. Goal preview (same page, after Preview)

| Part | Content |
| --- | --- |
| Top | Back link "Edit the JSON", "Check before adding", the title |
| Warning box | Each warning, for example "One field wasn't recognised and will be ignored: mood" (GOAL-04) |
| Cards | "Starts", "Ends", "Asked on" with "· default" where the value was filled in. Also Reason, Identity, Obstacle plan, Target and the days |
| Questions | "Questions each night" list, minimum chip, "Good answer: No", weekdays |
| Actions | The goal's actions with their minutes, or "None" |
| Warnings | The duplicate-title card with its "Add it anyway" check, and the fifth-goal focus warning (GOAL-06, GOAL-07) |
| Button | "Add goal" (disabled until a duplicate is confirmed), and "Scoring starts tonight." or "Scoring starts on 4 January." **(data)** below it |

On saving the owner is taken to `/`.

## 8. Settings (`/settings`)

| Part | Content |
| --- | --- |
| Reminders card | Tick icon, "This phone gets reminders", "Every night at 11:00 PM" **(data)**, and "Last message arrived yesterday at 11:00 PM." **(data, left out if none)**. Buttons: "Send test message" and "Set up again" (to `/setup`) |
| No phone | "No phone is connected yet. Follow the setup steps to connect one." with a "Set up reminders" link in place of the card's good state |
| Did not arrive | "The last message didn't arrive. Send a test message to check." |
| This phone card | "Signed in until 2 April" **(data)** and "Sign out" |
| Footer | The logo tile and "Goal Tracker". No release label |

## Not in the designs

The setup page, the archive confirmation, and the status messages use the same tokens, cards and buttons and keep their wording (research.md, Decision 12).
