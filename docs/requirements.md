# Daily goal tracker: product requirements

18 December 2026

This personal app turns each goal into a few yes/no questions, asked every night at 11 PM. The answers set one status per goal: on track, slipping or off track. One bad day after good days never lowers that status.

## Using this with Spec Kit

Run one Spec Kit cycle per release, in order. Keep this file in the repository as `docs/requirements.md` and point each command at it.

| Command | What to give it from this document |
| --- | --- |
| `/speckit.constitution` | The Constitution section, once, before release 1 |
| `/speckit.specify` | The “Specify input” block for the release. It covers what and why only |
| `/speckit.clarify` | Answer from Terms, the requirement tables and Decisions. If an answer is missing here, add it here first |
| `/speckit.plan` | The Technical constraints section and the Data model |
| `/speckit.tasks`, then `/speckit.analyze` | Nothing extra. Check that every requirement ID in the release has a task |
| `/speckit.implement` | Nothing extra. The release is done when its acceptance scenarios pass |

Spec Kit asks for behaviour in `specify` and for the technology in `plan` ([Spec Kit reference](https://github.github.com/spec-kit/reference/agentic-sdd.html)), so the two are kept apart below.

**Reading the requirements.** Every requirement has a fixed ID and the release that delivers it. “Must” is implied throughout. If two statements disagree, the one with the ID wins, and for status the algorithm wins.

## Constitution

1. **One bad day is noise.** No screen, message or rule may treat a single bad day as failure.
2. **The owner’s answers are the only source of scores.** No AI, import or background job may create or change an answer.
3. **Same answers, same status.** Status comes from a pure, tested function with no clock, network or database access inside it.
4. **Answers are never lost.** Each tap is saved at once. Scores and statuses are derived and can be rebuilt from answers at any time.
5. **The night must be easy.** A check-in for three goals takes under two minutes, using taps only.
6. **The app never calls an AI service.** Claude may call the app; the app does not call Claude.
7. **Kind words.** The app never shows the words streak, broken, failed, lost or missed. An unanswered day is called “not answered”.
8. **Private by default.** One owner. The app opens with a password, and without it no goal, answer or setting can be seen or changed.
9. **Small releases.** Each release is usable on its own and never requires re-entering a goal or an answer.
10. **Test first for rules.** Status, scoring, dates and import checks have automated tests written before the code.

## Problem

The goal and its weekly review live only in memory today. One bad day starts a chain: the day feels ruined, checking is avoided, then an oversized plan fails too. The app exists to break that chain.

## Scope

Version 1 is releases 1 to 5 below, for one person, on an Android phone.

| Area | In version 1 | Not in version 1 |
| --- | --- | --- |
| Goals | Add, edit, pause, archive, complete, extend | Sharing, teams, templates |
| Claude | Claude connects to the app to create goals, read progress and set today’s action | AI inside the app, voice |
| Tracking | Nightly yes/no check-in, late answers, history | Automatic tracking from other apps |
| Progress | Status, good days out of 14, time elapsed, one optional result number | Weekly review screen, forecasts |
| Phone | Installable web app with notifications | App store apps, home screen widgets, iPhone support |
| Accounts | One owner | Sign-up, billing |

### Success after 30 days of use

- At least 25 of 30 nights answered.
- Median check-in under two minutes, from opening to last answer.
- At least 80% of comeback days answered.

## A day in the app

The app asks for attention twice a day: a morning message per goal and one check-in at night.

```mermaid
flowchart LR
  M["7 AM: morning message<br/>one per goal"] --> P["Plan today<br/>ask Claude or pick an action"]
  P --> D["During the day<br/>do it and tick it off"]
  D --> R["11 PM: reminder<br/>skipped if all answered"]
  R --> C["Check-in<br/>yes or no"]
  C --> S["Status updated<br/>by fixed rules"]
  S -->|next day| M
  C -->|not answered| O["Day stays open until<br/>11 PM the next day"]
  O --> S
```

## Terms

These words have one meaning everywhere in this document.

| Term | Meaning |
| --- | --- |
| Evening time | When the nightly reminder is sent and the previous day closes. 11:00 PM by default |
| Tracking start | The later of the goal’s start date and the day it was added. If it is added after the evening time, the next day |
| Scheduled day | A date from tracking start to the end date, both included, that is an active weekday and not paused |
| Open day | A scheduled day from its midnight until the evening time on the next calendar day. Then it closes |
| Good answer | The answer a question defines as good, either yes or no |
| Minimum question | The one question per goal that is the smallest version that still counts |
| Answered day | Every question due that day has an answer. On a comeback day, the minimum question has an answer |
| Unanswered day | A scheduled day that closed with no answers at all |
| Daily score | The share of that day’s due questions with a good answer, from 0 to 1 |
| Good day | A day with a daily score of two-thirds or more |
| Comeback day | The next scheduled day after one that was not good or closed with no answers at all (an unanswered day). A day that closes partly answered but scores good is good, so the next day is normal |

## Goals

A goal is planned outside the app, in a chat with Claude, and arrives as JSON. In release 1 it is pasted in; from release 3 Claude can save it directly.

### Goal format

```json
{
  "version": 1,
  "title": "Read six books",
  "why": "I want evenings that leave me sharper, not tired",
  "identity": "I am someone who reads every day",
  "obstacle_plan": "If I get home late, I read one page in bed",
  "start_date": "2026-12-18",
  "end_date": "2027-03-18",
  "active_days": ["mon", "tue", "wed", "thu", "fri", "sat", "sun"],
  "target": { "unit": "books", "start": 0, "goal": 6 },
  "questions": [
    { "text": "Did you read at least one page?", "good_answer": "yes", "minimum": true },
    { "text": "Did you read at least 20 pages?", "good_answer": "yes" },
    { "text": "Did you scroll your phone in bed?", "good_answer": "no" },
    { "text": "Did you pick tomorrow's reading time?", "good_answer": "yes",
      "weekdays": ["mon", "wed", "fri"] }
  ],
  "actions": [
    { "text": "Read one page before turning off the light", "minutes": 10 },
    { "text": "Read a chapter with your phone in another room", "minutes": 30 }
  ]
}
```

| Field | Required | Default | Valid values |
| --- | --- | --- | --- |
| `version` | Yes |  | `1` |
| `id` | No | None | Present only in exported goals. Used by GOAL-12 |
| `title` | Yes |  | 1 to 80 characters after trimming |
| `why`, `identity`, `obstacle_plan` | No | Empty | Up to 300 characters each |
| `start_date` | No | Today | A real date, `YYYY-MM-DD`. Past or future |
| `end_date` | No | 3 calendar months after the later of the start date and today | After the start date and not before today. An end date that is given and is before today is an error |
| `active_days` | No | All seven | At least one of `mon` to `sun`, no repeats |
| `target` | No | None | `unit` of 1 to 20 characters; `start` and `goal` are numbers that differ |
| `questions` | Yes |  | 1 to 7 items |
| `questions[].text` | Yes |  | 1 to 200 characters |
| `questions[].good_answer` | No | `yes` | `yes` or `no` |
| `questions[].weekdays` | No | Every active day | At least one, all within `active_days` |
| `questions[].minimum` | No | The first question without `weekdays` | `true` on one question at most, which must not have `weekdays` |
| `actions` | No | Empty list | Up to 30 items |
| `actions[].text` | Yes |  | 1 to 200 characters |
| `actions[].minutes` | Yes |  | `10`, `30` or `60` |

If every question has `weekdays`, the goal is invalid, because no question can be the minimum.

Every text field is trimmed before it is checked and saved, so a value that is only spaces counts as empty.

### Requirements

| ID | Requirement | Release |
| --- | --- | --- |
| GOAL-01 | A goal can be added by pasting JSON or choosing a `.json` file | 1 |
| GOAL-02 | JSON inside a Markdown code block, or with chat text before and after it, is accepted if it contains exactly one JSON object | 1 |
| GOAL-03 | All errors are shown together. Each names the field and says what is wrong in plain words. Nothing is saved until there are none | 1 |
| GOAL-04 | Unknown fields are ignored and listed as a warning | 1 |
| GOAL-05 | Before saving, a read-only preview shows every value with defaults filled in and the minimum question marked | 1 |
| GOAL-06 | If an active goal has the same title, compared after trimming and ignoring case, the app asks for confirmation before adding another | 1 |
| GOAL-07 | Adding a fifth active goal, or any later one, shows a warning about focus but is allowed | 1 |
| GOAL-08 | A goal can be archived, after a confirmation. It leaves the dashboard and notifications, and its history is kept. In release 1 archiving cannot be undone | 1 |
| GOAL-09 | Every field can be edited in the app, and a goal can be created from a blank form using the same checks | 2 |
| GOAL-10 | Changes to questions, active days or good answers apply from today if today has no answers yet, otherwise from tomorrow. Earlier days keep their wording and score | 2 |
| GOAL-11 | A goal can be paused, with an optional resume date, from today if today has no answers yet, otherwise from tomorrow | 2 |
| GOAL-12 | A goal can be exported in the same format with its `id`. Importing that file shows the differences and, once confirmed, updates the goal without touching its history | 5 |
| GOAL-13 | After the end date no more days are scheduled. The app then offers complete, extend with a new end date, or archive. Extending continues the same status and history | 5 |
| GOAL-14 | An archived goal can be deleted for good after a confirmation that names the goal. Its answers are deleted with it | 2 |

**Date rule.** If the month three months later has no matching day, its last day is used: 30 November 2026 gives 28 February 2027.

### Writing good questions

These rules are for the Claude skill that plans goals. The skill is separate from the app’s code.

- 3 to 5 questions, each answerable with yes or no in five seconds.
- Each is about an action within the person’s control that day, never an outcome.
- One action per question, with a number where it helps.
- One question is the minimum: doable in 10 minutes on the worst day.
- 12 to 15 actions, with at least four of 10 minutes.
- If three honest daily questions cannot be found, the skill says so and helps reshape the goal.

## Nightly check-in

| ID | Requirement | Release |
| --- | --- | --- |
| CHK-01 | Each goal due that day gets one screen with its questions and large Yes and No buttons. Finishing one goal opens the next | 1 |
| CHK-02 | Answers are yes or no only. There is no skip or partial answer | 1 |
| CHK-03 | Each tap is saved at once. Leaving halfway keeps every answer given | 1 |
| CHK-04 | A day can be answered and changed at any time while it is open, including before the reminder | 1 |
| CHK-05 | When yesterday and today are both open, today is shown first and yesterday is a quiet link. Older days are never offered | 1 |
| CHK-06 | Opening a reminder goes to the date it was sent for, even after midnight. If that day has closed, the app says so and opens today | 1 |
| CHK-07 | A day is scored as soon as it is an answered day, and again after any change | 1 |
| CHK-08 | When a day closes partly answered, its remaining due questions count as not good | 1 |
| CHK-09 | After each goal, a result line shows the score, the status and whether the status changed. If it was not a good day, it also shows the minimum question as tomorrow’s small step | 1 |
| CHK-10 | One optional note of up to 200 characters can be added per goal per day | 2 |
| CHK-11 | A day with no due goals shows “Nothing to answer today” and sends no reminder | 1 |

**Result line (CHK-09).** The line starts with the score, “3 of 4 today.”, then says what happened to the status:

| Case | Wording |
| --- | --- |
| Not a good day, still on track | “Still on track: one day like this does not change it.” |
| Any other day with no change | “Still on track.”, “Still slipping.” or “Still off track.” |
| Status moved up | “Moved up to on track.” or “Moved up to slipping.” |
| Status moved down | “Now slipping.” or “Now off track.” |

A day that was not good ends with “Tomorrow’s small step:” and the minimum question. A question that starts “Did you” loses those words and the “?”, so “Did you read at least one page?” becomes “read at least one page.” Any other question is shown as written. For yesterday, the line names the date, “0 of 4 on 20 December.”, and says “Today’s small step:”. The result line stays on screen until the owner taps “Next goal”.

**Example for CHK-09:** “0 of 4 today. Still on track: one day like this does not change it. Tomorrow’s small step: read at least one page.”

## Status rules

Status is calculated per goal from its daily scores, oldest first. The algorithm below is the single definition.

| Status | Colour | Average of the last five scores |
| --- | --- | --- |
| On track | Green | Two-thirds or more |
| Slipping | Yellow | One-third or more, below two-thirds |
| Off track | Orange | Below one-third |

### Algorithm

```text
status = ON_TRACK; scores = []; goodRun = 0; unansweredRun = 0

for each scheduled day, oldest first:
  if the day is open and not an answered day: skip it for now

  if it is an unanswered day:
    unansweredRun += 1
    if unansweredRun == 1:                 # the first one is left out of the scores,
      goodRun = 0; continue                # but it ends a run of good days
    score = 0
  else:
    unansweredRun = 0
    score = daily score                    # see STA-02 and BAD-03

  append score to scores
  good    = score >= 2/3
  goodRun = goodRun + 1 if good else 0
  average = mean of the last 5 scores      # fewer if fewer exist
  target  = ON_TRACK  if average >= 2/3
            SLIPPING  if average >= 1/3
            OFF_TRACK otherwise

  if good and target is better than status:
    status = target; goodRun = 0
  else if good and status is not ON_TRACK and goodRun >= 2:
    status = one level better; goodRun = 0
  else if not good and target is worse than status
          and at least 2 of the last 3 scores are below 2/3:
    status = one level worse
```

### Requirements

| ID | Requirement | Release |
| --- | --- | --- |
| STA-01 | Status follows the algorithm exactly | 1 |
| STA-02 | The daily score is good answers divided by due questions, all counted equally | 1 |
| STA-03 | Comparisons with one-third and two-thirds are exact, so 2 of 3 is a good day. Percentages are rounded only for display | 1 |
| STA-04 | Any change to an answer recalculates the goal from that date forward | 1 |
| STA-05 | Days that are not scheduled are ignored. They neither help nor interrupt a run | 1 |
| STA-06 | “Days in status” counts scheduled days from the one that set the status to the latest scored or closed day, both included. The starting On track status counts from the first scored or closed day, which shows 1. Before that day it shows “New” | 1 |

### Test vectors

Each row is one scheduled day. “None” is an unanswered day. The status function must reproduce every row.

| Case | Daily scores | Status after each day |
| --- | --- | --- |
| One bad day | 3/4 ×5, 0, 2/3, 3/4 | On track ×8 |
| Slump and recovery | 3/4 ×5, 0, 0, 0, 2/3, 3/4, 3/4, 3/4 | On track ×6, Slipping, Off track, Off track, Slipping, Slipping, On track |
| Unanswered nights | 1 ×5, None, None, None, 2/3, 1 | On track ×7, Slipping, Slipping, On track |
| Bad start | 0, 0, 0, 2/3, 3/4, 3/4 | On track, Slipping, Off track, Off track, Slipping, Slipping |
| Unanswered night ends a run | 0, 0, 0, 2/3, None, 2/3 | On track, Slipping, Off track ×4 |
| Minimum only | 1/4, 2/3, 1/4, 2/3, 1/4, 2/3, 1/4, 2/3 | On track ×2, Slipping ×6 |

These properties are required as property tests over all 262,144 nine-day patterns of bad, minimum-only, full and unanswered days on a four-question goal:

- A bad day after two good days never lowers the status.
- A good day never lowers the status, and a bad day never raises it.
- The first unanswered day in a row never changes the status.
- The status never falls more than one level in a day.
- Four good days in a row always end on track.

## After a bad day

The next scheduled day becomes a comeback day, which asks for one small thing only.

| What happens to the owner | What the app does |
| --- | --- |
| The day feels ruined | Says first what did not change: “Still on track. 11 of your last 14 days were good.” |
| Checking is avoided | Asks one question instead of four, answerable from the notification |
| The next plan is too big | Offers only 10-minute actions until the next good day |

| ID | Requirement | Release |
| --- | --- | --- |
| BAD-01 | Each goal has its own comeback days, as defined in Terms. A goal’s first scheduled day is never one | 2 |
| BAD-02 | Whether today is a comeback day is decided when today’s first answer is given, and then stays fixed. Until then, completing yesterday with a good day turns today back into a normal day | 2 |
| BAD-03 | The check-in shows only the minimum question. A good answer scores the day two-thirds; the other answer scores 0 | 2 |
| BAD-04 | After the minimum question, “Answer the rest” is offered but never required. Once all are answered, the normal daily score applies, but never less than two-thirds if the minimum answer was good | 2 |
| BAD-05 | If the day was good, the next scheduled day is normal. If not, it is another comeback day | 2 |
| BAD-06 | The comeback reminder is sent for that goal alone, with Yes and No buttons that save the answer without opening the app. A tap after that day has closed saves nothing and says so | 2 |
| BAD-07 | However many days went unanswered, the app asks only about today, plus the quiet link in CHK-05 | 2 |
| BAD-08 | “Good days” is shown as “11 of your last 14 days were good”, over the last 14 scored or closed scheduled days. It is hidden when there are fewer than five such days or fewer than half were good | 2 |
| BAD-09 | On a comeback day, only 10-minute actions are offered, in the app and through Claude | 3 |

Doing only the minimum cannot hide a slide. In simulation, it left goals of two to seven questions below on track on every day after the first week.

## Dashboard

The home page answers “how am I doing?” in five seconds on a phone.

| ID | Requirement | Release |
| --- | --- | --- |
| DSH-01 | One row per active goal sits at the top of the page, in the order the goals were added | 1 |
| DSH-02 | Each row shows the status as colour, icon and word together, and the days in status, such as “On track for 12 days” | 1 |
| DSH-03 | Each row shows the last 14 calendar days as dots: good, not good, not answered, still open, or not scheduled. The dots differ in shape as well as colour. A day that is open and already an answered day shows good or not good. “Still open” means open and not yet an answered day | 1 |
| DSH-04 | Each row shows time elapsed as “Day 24 of 91”, counted from the goal’s start date with both ends included, and visually separate from status | 1 |
| DSH-05 | A banner opens the check-in when today is open and not fully answered | 1 |
| DSH-06 | A slipping or off-track row says the way back: “Two good days in a row move this up.” | 1 |
| DSH-07 | With no goals, the page shows how to add the first one | 1 |
| DSH-08 | A goal that has not started shows “Starts on 4 January”, and one past its end date shows “Finished on 18 March” | 1 |
| DSH-09 | Goals can be reordered. Paused and archived goals are in a separate list | 2 |
| DSH-10 | A goal page shows its reason, identity line, obstacle plan, questions and edit controls. Feature 002 shows everything but the edit controls, read-only, in release 1 | 2 |
| DSH-11 | The goal page also shows a full calendar of days with answers, notes and changes made through Claude. Feature 002 does not build this | 4 |

**Dashboard details (release 1).**

- Each row links to its goal page. Quiet “Add a goal” and “Settings” links sit below the rows. There is no menu or tab bar.
- Before a goal’s first scored or closed day, the row shows the on-track colour, icon and word, with “New” where “for 12 days” would be.
- “Not started” means the start date is after today. A goal that starts today but was added after the evening time shows “Day 1 of 91”, status New and no scored dots, until its first scheduled day.
- A finished goal keeps its final status and dots. “Finished on 18 March” replaces “Day N of M”, and the way-back line is left out because no more days are scheduled.

## Notifications

The phone gets one message per goal each morning and one reminder at night. Comeback goals get their own one-question reminder instead.

| ID | Requirement | Release |
| --- | --- | --- |
| NTF-01 | The evening reminder is sent at the evening time, covering every goal due today that is not yet answered. If all are answered, nothing is sent | 1 |
| NTF-02 | At the evening time, the previous day is closed and scores are updated before any message is sent | 1 |
| NTF-03 | Messages are sent within one minute of their due time. If sending was down, a message up to 60 minutes late is still sent and an older one is dropped | 1 |
| NTF-04 | The phone never shows the same message twice. If sending is interrupted, it is retried and replaces the earlier copy | 1 |
| NTF-05 | Setup walks through installing the app, allowing notifications, exempting Chrome from battery saving, checking Do Not Disturb, and receiving a test message | 1 |
| NTF-06 | Settings has a “Send test message” button and warns when no phone is connected or the last message did not arrive. The warning says “didn’t arrive”, never “failed” | 1 |
| NTF-07 | Each active goal scheduled today gets its own morning message at the morning time, 7:00 AM by default | 2 |
| NTF-08 | The message text follows the first matching row in the table below | 2 |
| NTF-09 | Each case has at least three wordings, and the same wording is never used on two days in a row for a goal | 2 |
| NTF-10 | Tapping a morning message opens that goal’s row. Tapping the evening reminder opens the check-in | 2 |
| NTF-11 | The morning time can be set from 4:00 AM to 12:00 noon, the evening time from 6:00 PM to 11:59 PM, and the time zone to any standard zone. Asia/Kolkata is the default. Changes apply from the next message | 2 |
| NTF-12 | A privacy setting replaces goal titles and questions with “You have a goal to check” and removes the answer buttons | 2 |

In release 1, tapping the evening reminder opens the check-in as set out in CHK-06.

**Message wording (release 1).**

- Evening reminder: “One goal to answer. It takes about a minute.”, “Two goals to answer. …” up to nine with the count spelled out, and “10 goals to answer. …” from ten. Goals already answered are not counted.
- Test message: title “Test message”, body “If you can read this, reminders will reach you.” Tapping it opens the dashboard.
- App icon: a white tick on the on-track green (#166534), as PNG files at 192 and 512 pixels.

### Message order and samples

The “small step” is a 10-minute action from the goal’s list, taken in turn. If there is none, it is the minimum question. The good-days sentence is left out whenever BAD-08 hides it.

| Order | Case | Sample |
| --- | --- | --- |
| Morning 1 | Comeback day, on track | **Still on track: Read six books.** 11 of your last 14 days were good. One page is enough today. |
| Morning 2 | Comeback day, not on track | **One small thing today: Read six books.** Just one question tonight: did you read at least one page? |
| Morning 3 | No scored day yet | **Day one: Read six books.** Small step: read one page before turning off the light. |
| Morning 4 | The last scored day raised the status | **Moving up: Read six books.** Your recent good days did that. |
| Morning 5 | On track | **On track for 12 days: Read six books.** Keep it simple today. |
| Morning 6 | Slipping | **Slipping for 2 days: Read six books.** Two good days in a row move this up. |
| Morning 7 | Off track | **Off track for 4 days: Read six books.** You wanted evenings that leave you sharper. Small step: one page. |
| Evening | Normal day | **Two goals to answer.** It takes about a minute. |
| Evening | Comeback day | **Read six books.** Did you read at least one page? \[Yes\] \[No\] |

If yesterday is still open and not fully answered, the morning message ends with “Yesterday is still open if you want it.”

## Claude connection

From release 3, Claude can read progress and save goals or actions from a chat, using the owner’s existing Claude plan.

| Tool | What it does | Changes data | Release |
| --- | --- | --- | --- |
| `list_goals` | Lists active and paused goals with status and whether today is a comeback day | No | 3 |
| `get_progress` | Returns one goal’s details, questions, answers, notes, scores and status for up to 90 days | No | 3 |
| `create_goal` | Adds a goal from the goal format | Yes | 3 |
| `update_goal` | Changes a goal’s fields, questions or actions | Yes | 3 |
| `set_today_action` | Sets today’s action for one goal, with its minutes | Yes | 3 |
| `record_result` | Records a goal’s result number for a date | Yes | 4 |

| ID | Requirement | Release |
| --- | --- | --- |
| CLD-01 | Claude cannot answer a check-in, change an answer, or pause, archive or delete a goal. No tool for these exists | 3 |
| CLD-02 | `create_goal` and `update_goal` use the same checks, errors and timing rules as the app (GOAL-03, GOAL-04, GOAL-10) | 3 |
| CLD-03 | If an active goal has the same title (compared as in GOAL-06), `create_goal` returns an error unless the call says a duplicate is intended | 3 |
| CLD-04 | `set_today_action` replaces any earlier action for that day, and refuses more than 10 minutes on a comeback day | 3 |
| CLD-05 | Access needs a random secret key of at least 32 bytes, created in Settings, shown once and stored only as a hash | 3 |
| CLD-06 | One key is active at a time. Creating a new one cancels the old one at once, and a key can be cancelled without replacement | 3 |
| CLD-07 | The key is read only from the `Authorization` request header, never from the web address | 3 |
| CLD-08 | A missing, wrong or cancelled key gets a 401 response with no data. Each key is limited to 60 requests a minute | 3 |
| CLD-09 | Every change made through Claude is recorded with the tool, the goal, the time and what changed | 3 |
| CLD-10 | If the connection fails, check-ins, notifications and the dashboard are unaffected, and goals can still be pasted | 3 |

**Gate before release 3.** In Claude, start adding a custom connector and check that “API key” is offered as a sign-in method. Anthropic’s help page lists it for Pro ([Claude Help](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp)), while its developer page calls it a limited beta ([Claude docs](https://claude.com/docs/connectors/building/authentication)). If it is missing, replace CLD-05 to CLD-07 with OAuth sign-in before writing the release 3 spec.

**Owner’s setting.** In Claude, keep approval on for every tool that changes data.

## Today’s action

| ID | Requirement | Release |
| --- | --- | --- |
| ACT-01 | A goal can have one action for today. It shows on the goal’s row with a tick box, and again in the check-in if not ticked | 3 |
| ACT-02 | Actions never affect the score or the status | 3 |
| ACT-03 | “Plan today” offers up to three actions from the goal’s list, one each of 10, 30 and 60 minutes where available, choosing those offered longest ago. The owner can pick one, edit it or type another | 4 |
| ACT-04 | When the goal is slipping or off track, the 10-minute action is listed first | 4 |
| ACT-05 | With an empty list, “Plan today” opens a text box | 4 |

## Result number

An optional number shows what the work has produced, such as “2 of 6 books”. Status shows whether the work is being done.

| ID | Requirement | Release |
| --- | --- | --- |
| RES-01 | A goal with a `target` shows its current number, goal number, unit, progress bar and last update date on its row | 4 |
| RES-02 | The result never affects the score or the status | 4 |
| RES-03 | Progress is (current − start) ÷ (goal − start), shown between 0% and 100%, so numbers can count up or down | 4 |
| RES-04 | The number is updated in the app or through Claude. One value is kept per date, and a second one replaces it | 4 |
| RES-05 | The goal page shows past values as a line over time | 4 |
| RES-06 | After seven days without an update, the row shows how long ago it was updated. No notification is sent | 4 |
| RES-07 | A goal without a `target` shows nothing in its place. A target can be added later | 4 |

## Quality

| ID | Requirement | Release |
| --- | --- | --- |
| QLT-01 | The app opens with one password and no user name. There is no sign-up, “forgot password” link or change-password screen | 1 |
| QLT-02 | A phone stays signed in for 90 days from last use, so the nightly check-in does not ask for the password. Settings has a “Sign out” button | 1 |
| QLT-03 | Every page and request that reads or changes data needs a signed-in session, apart from the password page and the health check. From release 3, the Claude connection uses its own key instead | 1 |
| QLT-04 | The dashboard and check-in show their main content within 2.5 seconds in a Lighthouse mobile test with default settings | 1 |
| QLT-05 | Buttons are at least 44 by 44 pixels, text meets WCAG AA contrast, and status, dots and buttons have text for screen readers | 1 |
| QLT-06 | Skipped by the owner: no backup is built. Not part of any release | Skipped |
| QLT-07 | Imported text is shown as plain text, never run as code or HTML. Input over 100 KB is refused | 1 |
| QLT-08 | The check-in works fully when notifications are off or failing | 1 |
| QLT-09 | A health check reports a problem if the message sender has been silent for 10 minutes or the last three messages did not arrive. An outside uptime service watches it and emails the owner | 5 |
| QLT-10 | Answers tapped without a connection are kept on the phone and sent later. An answer tapped before its day closed counts even if it arrives up to 48 hours later, and the latest tap wins | 5 |
| QLT-11 | Logs never contain the password, answers, notes, goal text, keys or notification addresses | 1 |
| QLT-12 | The password is stored only as a bcrypt hash and is set or changed directly in the database. A change works at once, without a restart, and signs out every phone and browser | 1 |
| QLT-13 | After five wrong passwords in 15 minutes from one network address, that address must wait 15 minutes. Phones already signed in are not affected | 1 |
| QLT-14 | Until a password is set in the database, the app shows “No password set” and nothing else. A visitor can never set the first password | 1 |

### Setting or changing the password

Run this in the database, with a password of 12 to 72 characters. It is used for the first password and for a forgotten one.

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;
UPDATE users
SET password_hash = crypt('your new password', gen_salt('bf', 12));
```

Typing the plain password straight into the column does not work, because the app only accepts a hash.

## Releases

A release contains every requirement marked with its number. It is done when its scenarios pass and all earlier scenarios still pass.

### Release 1: Launch

The owner can add the current goal, answer it every night after a reminder, and see its status.

**Specify input:**

```text
Build release 1 of the daily goal tracker described in docs/requirements.md.
The single owner opens the app with a password, adds a goal by pasting JSON,
previews it and saves it.
Each evening a reminder arrives on the phone. The owner answers yes/no
questions per goal, and the dashboard shows each goal's status, last 14 days
and time elapsed. Yesterday can still be answered until the next evening.
Include every requirement marked Release 1, using its ID, and the definitions
in Terms. Out of scope: anything marked Release 2 to 5.
```

**Acceptance scenarios:**

- [ ] Given JSON without dates, when it is added on 18 December 2026, then the end date is 18 March 2027 and the row shows “Day 1 of 91”.
- [ ] Given JSON with no title and a wrong date, when it is pasted, then both errors are shown and nothing is saved.
- [ ] Given JSON with a start date of 1 September 2026 and no end date, when it is added on 18 December 2026, then the end date is 18 March 2027.
- [ ] Given a goal that started on 1 December, when it is added on 18 December at 3 PM, then the first scored day is 18 December and the row shows day 18.
- [ ] Given a goal added at 11:30 PM, then its first scheduled day is the next day.
- [ ] Given a reminder for 20 December opened at 12:20 AM on the 21st, then the answers are saved to 20 December.
- [ ] Given 20 December is unanswered, when the evening time passes on the 21st, then it closes as not answered and can no longer be changed.
- [ ] Given 2 of 4 questions answered well and the rest untouched, when the day closes, then its score is 2/4.
- [ ] Given every goal is answered by 9 PM, then no reminder is sent.
- [ ] Given the message sender restarts at 11 PM, then the phone shows exactly one reminder.
- [ ] Given every test vector and property in Status rules, then the status function passes.
- [ ] Given nobody is signed in, when any page or request for data is opened, then no data is returned and the password page is shown.
- [ ] Given the phone’s screen has been off for three hours, then the reminder arrives within five minutes of 11 PM.

**Password scenarios:**

- [ ] Given the password is changed with the SQL command, then the new one works at once, the old one is refused, and signed-in phones must sign in again.
- [ ] Given five wrong passwords in a row, then the sixth try is refused for 15 minutes even if it is right, and a phone already signed in still works.
- [ ] Given a new database with no password, when the app is opened, then it shows “No password set” and offers no way to set one.

### Release 2: Bad days

A bad day is followed by one easy question, and each morning starts with an encouraging status message.

**Specify input:**

```text
Build release 2 of the daily goal tracker described in docs/requirements.md.
After a bad or unanswered day, the next scheduled day is a comeback day with
one question that can be answered from the notification. Each goal sends a
morning message chosen by the message order table. The owner can edit, pause,
reorder and permanently delete goals, add notes, and change message times.
Include every requirement marked Release 2, using its ID. Out of scope:
anything marked Release 3 to 5.
```

**Acceptance scenarios:**

- [ ] Given yesterday scored 0, when today’s check-in opens, then one question is shown, and a good answer scores the day two-thirds.
- [ ] Given a good minimum answer, when the rest are then answered badly, then the score stays two-thirds.
- [ ] Given a comeback reminder, when Yes is tapped on the notification, then the answer is saved without the app opening.
- [ ] Given yesterday is open and unanswered, when it is completed as a good day before today’s first answer, then today shows all questions.
- [ ] Given four unanswered days, when the app opens, then only today is asked about and yesterday is a link.
- [ ] Given three active goals scheduled today, then three morning messages arrive, each with its own status and day count.
- [ ] Given a goal on track after one bad day, then the morning message says it is still on track.
- [ ] Given today already has an answer, when a question is edited, then the change starts tomorrow and no past score changes.
- [ ] Given a goal paused for a week, then those days send nothing, and its status is unchanged when it resumes.

### Release 3: Claude

The owner can plan a goal or ask for help with today in a Claude chat, and the app updates.

**Specify input:**

```text
Build release 3 of the daily goal tracker described in docs/requirements.md.
Claude can connect to the app with a secret key, list goals, read progress,
create and update goals, and set today's action. Claude can never answer a
check-in or change an answer. Today's action shows on the goal's row.
Include every requirement marked Release 3, using its ID. Complete the gate
in Claude connection first. Out of scope: anything marked Release 4 or 5.
```

**Acceptance scenarios:**

- [ ] Given a goal planned in a Claude chat on the phone, when the owner approves it, then it appears on the dashboard with nothing copied.
- [ ] Given Claude is asked about the last seven days, then every score and status it receives matches the app.
- [ ] Given Claude is asked to answer tonight’s check-in, then nothing in the app changes.
- [ ] Given a comeback day, when a 30-minute action is sent, then it is refused with the reason.
- [ ] Given a cancelled key, then the request gets a 401 with no data.
- [ ] Given the Claude connection is switched off, then the release 1 and 2 scenarios still pass.

### Release 4: Direction

The owner can see how close each goal is to its finish, and get an action for today in one tap.

**Specify input:**

```text
Build release 4 of the daily goal tracker described in docs/requirements.md.
A goal can carry a result number that is updated in the app or through Claude
and never affects status. "Plan today" offers small actions from the goal's
own list. The goal page shows the full history.
Include every requirement marked Release 4, using its ID. Out of scope:
anything marked Release 5.
```

**Acceptance scenarios:**

- [ ] Given 2 of 6 books, when 3 is recorded, then the bar shows 50% and the status is unchanged.
- [ ] Given a target from 60 down to 30, when the number is 45, then the bar shows 50%.
- [ ] Given a comeback day, when “Plan today” opens, then only 10-minute actions are offered.
- [ ] Given an empty action list, when “Plan today” opens, then a text box is shown.
- [ ] Given a question edited last week, when an older day is opened in the history, then it shows the old wording.

### Release 5: Finish

The app handles weak connections, the end of a goal, and its own failures.

**Specify input:**

```text
Build release 5 of the daily goal tracker described in docs/requirements.md.
Answers work offline and are sent later. A goal past its end date can be
completed, extended or archived. Goals can be exported and re-imported as an
update. The owner is emailed when message sending stops working.
Include every requirement marked Release 5, using its ID.
```

**Acceptance scenarios:**

- [ ] Given no connection at 10:55 PM, when answers are tapped and the phone reconnects the next evening after that day closed, then they count for the right day.
- [ ] Given the end date was yesterday, when the app opens, then it offers complete, extend and archive.
- [ ] Given an exported goal, when it is imported unchanged, then the app reports no differences.
- [ ] Given an exported goal with one question changed, when it is imported, then only that difference is shown and past days are unchanged.
- [ ] Given the message sender is stopped, then the owner is emailed within 20 minutes.

## Technical constraints

Give this section and the Data model to the plan command. The app runs as two small services and one database on Railway, from one repository.

```mermaid
flowchart TB
  Phone["Android phone<br/>web app on the home screen"] <-->|HTTPS| Web
  Push["Google push service"] -->|notification| Phone
  subgraph Railway
    Web["web<br/>pages, API, password<br/>/mcp from release 3"] <--> DB[("Postgres")]
    Worker["worker<br/>checks every minute"] <--> DB
  end
  Worker -->|due messages| Push
  Claude["Claude<br/>on the owner's plan"] <-->|secret key, release 3| Web
  Repo["GitHub monorepo"] -->|push to main deploys| Railway
```

The Claude box and its link arrive in release 3. Everything else exists from release 1.

| ID | Constraint | Release |
| --- | --- | --- |
| TEC-01 | TypeScript in one pnpm workspace. `web` is a Next.js app and `worker` is a plain Node process | 1 |
| TEC-02 | The database is Postgres on Railway. Only `packages/db` talks to it | 1 |
| TEC-03 | Status and scoring live in `packages/core` as pure functions, used by both services | 1 |
| TEC-04 | The goal format is defined once, in `packages/goal-format`, and also produces a JSON Schema file for the Claude skill | 1 |
| TEC-05 | The worker is always on and checks for due work every minute. Railway’s cron is not used, because it can start minutes late and needs at least five minutes between runs ([Railway](https://docs.railway.com/guides/cron-jobs)) | 1 |
| TEC-06 | Notifications use standard Web Push with high urgency and a 60-minute lifetime. Each message has a fixed tag, so a resend replaces the first copy | 1 |
| TEC-07 | Sending claims the `notifications` row first, then sends, then marks it sent. A claim older than two minutes may be retried | 1 |
| TEC-08 | Dates are stored as local calendar dates in the owner’s time zone. Moments are stored in UTC | 1 |
| TEC-09 | Day closing is safe to run twice, and also runs when data is read, so a stopped worker never shows a wrong status | 1 |
| TEC-10 | Each service builds from the repository root with its own filtered command. Watch paths include the service’s folder and `/packages/**`, because Railway sets only the service’s own folder on import ([Railway](https://docs.railway.com/deployments/monorepo)) | 1 |
| TEC-11 | Database migrations run once per release before either service starts, and never break the version still running | 1 |
| TEC-12 | The app runs in one Railway environment, which is also where it is checked, with its own database, password and keys, not shared with any other project. There is no staging environment | 1 |
| TEC-13 | The Claude connection is a remote MCP server inside `web` at `/mcp`, over HTTPS on port 443 | 3 |

### Repository layout

```text
apps/
  web/            Pages, API, service worker, password page, /mcp from release 3
  worker/         Closes days, sends messages
packages/
  core/           Status, scoring and date rules
  db/             Schema, migrations, queries
  goal-format/    Format definition, checks, JSON Schema output
  notifications/  Message texts, message order, push sending
  connector/      Claude tools and key checks, from release 3
docs/
  requirements.md This document
```

### Data model

Answers are the source of truth. `goal_days` is derived and can be deleted and rebuilt.

| Table | Key fields | Rules | Release |
| --- | --- | --- | --- |
| `users` | password\_hash, time\_zone, morning\_time, evening\_time, hide\_titles | One row, created by the first migration. Every other table leads back to it. password\_hash is empty until it is set | 1 |
| `push_subscriptions` | user, endpoint, keys, last\_success\_at, last\_failure\_at | Removed when the push service reports it expired | 1 |
| `goals` | user, title, why, identity, obstacle\_plan, start\_date, end\_date, tracking\_start, active\_days, target\_unit, target\_start, target\_goal, state, sort\_order | State is active, completed or archived | 1 |
| `goal_imports` | goal, source, raw\_json, imported\_at | Source is paste, file or Claude | 1 |
| `questions` | goal, text, good\_answer, is\_minimum, weekdays, position, active\_from, active\_to | An edit closes the old row and adds a new one | 1 |
| `actions` | goal, text, minutes, position, last\_offered\_on, removed\_at | Stored from release 1, used from release 2 | 1 |
| `check_ins` | goal, date, is\_comeback, note, opened\_at, answered\_at, closed\_at | One per goal per date. is\_comeback is false for all release 1 days | 1 |
| `answers` | check\_in, question, value, tapped\_at | One per question per check-in | 1 |
| `goal_days` | goal, date, outcome, score, status, days\_in\_status | Derived. Outcome is open, scored or not answered | 1 |
| `notifications` | user, goal, kind, date, due\_at, claimed\_at, sent\_at, wording, result | Unique on user, goal, kind and date | 1 |
| `goal_pauses` | goal, from\_date, to\_date | to\_date is empty while the pause has no end | 2 |
| `daily_actions` | goal, date, text, minutes, done\_at, added\_by | One per goal per date | 3 |
| `connector_keys` | user, key\_hash, created\_at, last\_used\_at, cancelled\_at | One active key at most | 3 |
| `connector_log` | user, tool, goal, change, called\_at | Changes only, not reads | 3 |
| `goal_results` | goal, date, value, added\_by | One per goal per date | 4 |

For the combined evening reminder, `goal` is empty in `notifications`, and the unique rule must treat two empty goals as equal.

## Decisions

Everything is settled except one gate. Rows marked “Default” were filled in during review and can be changed before the release they affect.

| Decision | Settled as | Source |
| --- | --- | --- |
| Purpose | Personal use by one owner | Owner |
| Where goals are planned | In a Claude chat, not in the app | Owner |
| AI inside the app | None. Claude connects to the app instead | Owner |
| Result number | Yes, optional, never affects status | Owner |
| Phone | Android, installable web app | Owner |
| Bad-day design | Comeback days, for feeling ruined, avoiding and overcorrecting | Owner |
| Delivery | Launch as soon as possible, then small releases | Owner |
| Hosting and repository | Railway, one monorepo | Owner |
| Evening time | 11:00 PM | Owner |
| Morning time | 7:00 AM | Default, release 2 |
| Sign-in | One password, changed in the database if forgotten | Owner |
| Technology | TypeScript, Next.js, Node, Postgres | Default, release 1 |
| Middle status name | Slipping | Default, release 1 |
| Strictness | Two-thirds, over the last five scores | Default, release 1 |
| Late answers | Until the next evening time | Default, release 1 |
| Backups | None. QLT-06 is skipped | Owner |
| Claude sign-in | Secret key, or OAuth if the key option is missing | Gate before release 3 |

## Sources

- [Ali Abdaal, “5 evidence-based ways to actually hit your goals”](https://www.youtube.com/post/Ugkx5QIGXnzATzdtuC3URTxia5mVdn13bWrt): the starting idea
- [Spec Kit, Agentic SDD reference](https://github.github.com/spec-kit/reference/agentic-sdd.html): command order and inputs
- [Railway, Cron Jobs](https://docs.railway.com/guides/cron-jobs) and [Deploying a Monorepo](https://docs.railway.com/deployments/monorepo)
- [Claude Help, custom connectors using remote MCP](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp)
- [Claude docs, Authentication for connectors](https://claude.com/docs/connectors/building/authentication)
