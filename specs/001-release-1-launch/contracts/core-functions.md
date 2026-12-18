# Contract: pure functions in `packages/core` and `packages/goal-format`

**Plan**: [../plan.md](../plan.md)

These are written test-first (Constitution X). None reads the clock, the network or the database. "Now" and the time zone are arguments. Dates are `YYYY-MM-DD` strings in the owner's zone.

## `packages/core`

```ts
type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
type Status = 'on_track' | 'slipping' | 'off_track';

// One scheduled day, oldest first. The caller decides open or closed and counts answers.
interface DayInput {
  date: string;
  open: boolean;          // the evening time on the next calendar day has not passed
  due: number;            // due questions that day, at least 1
  answered: number;       // due questions with any answer
  good: number;           // due questions with a good answer
}

interface DayResult {
  date: string;
  outcome: 'open' | 'scored' | 'not_answered';
  good: number | null;    // null when not_answered
  due: number;
  leftOut: boolean;       // the first unanswered day in a run
  status: Status;
  daysInStatus: number | null;   // null means "New"
}

computeStatus(days: DayInput[]): DayResult[]       // STA-01 to STA-06, the algorithm as written
isGoodDay(good: number, due: number): boolean      // 3 * good >= 2 * due (STA-03)

trackingStart(startDate: string, addedAt: Date, tz: string, eveningTime: string): string
defaultEndDate(startDate: string, today: string): string      // 3 months after the later date, month-end clamped
scheduledDays(trackingStart: string, endDate: string, activeDays: Weekday[]): Iterable<string>
isOpen(date: string, now: Date, tz: string, eveningTime: string): boolean   // until the evening time next day
dueQuestions(questions: QuestionRow[], date: string): QuestionRow[]
dotWindow(today: string, goal: GoalDates): Dot[]     // last 14 calendar days, DSH-03
dayNumber(startDate: string, endDate: string, today: string): { day: number; of: number }   // DSH-04
```

Test vectors: the five tables in "Status rules" of `docs/requirements.md`, including "Unanswered night ends a run". Properties over all 262,144 nine-day patterns:
- A bad day after two good days never lowers the status.
- A good day never lowers the status, and a bad day never raises it.
- The first unanswered day in a row never changes the status.
- The status never falls more than one level in a day.
- Four good days in a row always end on track.

## `packages/goal-format`

```ts
extractGoalJson(text: string): { ok: true; json: unknown } | { ok: false; error: FormatError }   // GOAL-02, QLT-07
parseGoal(json: unknown, ctx: { today: string }): ParseResult   // GOAL-03, GOAL-04, GOAL-05
goalJsonSchema: object                                           // JSON Schema file for the Claude skill (TEC-04)

type ParseResult =
  | { ok: true; goal: NormalisedGoal; warnings: string[] }
  | { ok: false; errors: { field: string; message: string }[]; warnings: string[] };
```

`NormalisedGoal` has every field with its default filled in and `minimum` set on exactly one question.

## `packages/notifications`

```ts
eveningWording(goalCount: number): { title: string; body: string; tag: string }   // the sample in "Message order and samples"
eveningLink(appUrl: string, date: string): string   // absolute link, `${appUrl}/check-in?date=${date}`
sendPush(subscription, payload, opts: { urgency: 'high'; ttl: 3600; topic: string }): Promise<SendResult>
```

Message text never contains the words streak, broken, failed, lost or missed (Constitution VII).
