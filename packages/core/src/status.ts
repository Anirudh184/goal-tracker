/**
 * Status and scoring rules (STA-01 to STA-06, TEC-03).
 *
 * Pure functions: no clock, network or database. The algorithm is the one in
 * "Status rules" of docs/requirements.md, transcribed as written. Fractions
 * are compared with whole numbers, never decimals (STA-03).
 */

export type Status = 'on_track' | 'slipping' | 'off_track';

/** A daily score as [good answers, due questions]. */
export type Fraction = readonly [good: number, due: number];

/** One scheduled day, oldest first. The caller decides open or closed and counts answers. */
export interface DayInput {
  date: string;
  /** The evening time on the next calendar day has not passed yet. */
  open: boolean;
  /** Due questions that day, at least 1. */
  due: number;
  /** Due questions with any answer. */
  answered: number;
  /** Due questions with a good answer. */
  good: number;
}

export interface DayResult {
  date: string;
  outcome: 'open' | 'scored' | 'not_answered';
  /** Good answers. Null when the day is open or not answered. */
  good: number | null;
  due: number;
  /** The first unanswered day in a row, which the status ignores. */
  leftOut: boolean;
  /** The status after this day. */
  status: Status;
  /** Scheduled days in this status, or null for "New" (STA-06). */
  daysInStatus: number | null;
}

const BY_RANK: readonly Status[] = ['off_track', 'slipping', 'on_track'];
const RANK: Record<Status, number> = { off_track: 0, slipping: 1, on_track: 2 };

/** A good day has a daily score of two-thirds or more. 2 of 3 counts (STA-03). */
export function isGoodDay(good: number, due: number): boolean {
  return 3 * good >= 2 * due;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function lcm(a: number, b: number): number {
  return (a / gcd(a, b)) * b;
}

/** The status the average of the last five scores points to, compared exactly. */
export function targetStatus(scores: readonly Fraction[]): Status {
  const window = scores.slice(-5);
  if (window.length === 0) return 'on_track';
  const common = window.reduce((acc, [, due]) => lcm(acc, due), 1);
  const sum = window.reduce((acc, [good, due]) => acc + good * (common / due), 0);
  const n = window.length;
  // average = sum / (n * common). Two-thirds and one-third without decimals.
  if (3 * sum >= 2 * n * common) return 'on_track';
  if (3 * sum >= n * common) return 'slipping';
  return 'off_track';
}

function atLeastTwoOfLastThreeNotGood(scores: readonly Fraction[]): boolean {
  const lastThree = scores.slice(-3);
  return lastThree.filter(([good, due]) => !isGoodDay(good, due)).length >= 2;
}

/** Computes the status after each scheduled day, oldest first (STA-01). */
export function computeStatus(days: readonly DayInput[]): DayResult[] {
  let status: Status = 'on_track';
  const scores: Fraction[] = [];
  let goodRun = 0;
  let unansweredRun = 0;
  let daysInStatus: number | null = null;
  const results: DayResult[] = [];

  const nextCount = (changed: boolean): number =>
    changed || daysInStatus === null ? 1 : daysInStatus + 1;

  for (const day of days) {
    const answeredDay = day.answered >= day.due;

    // An open day that is not an answered day is skipped for now.
    if (day.open && !answeredDay) {
      results.push({
        date: day.date,
        outcome: 'open',
        good: null,
        due: day.due,
        leftOut: false,
        status,
        daysInStatus,
      });
      continue;
    }

    let outcome: DayResult['outcome'];
    let goodCount: number | null;
    let score: Fraction;

    if (!day.open && day.answered === 0) {
      // An unanswered day. The first one in a row is left out and ends a run of good days.
      unansweredRun += 1;
      if (unansweredRun === 1) {
        goodRun = 0;
        daysInStatus = nextCount(false);
        results.push({
          date: day.date,
          outcome: 'not_answered',
          good: null,
          due: day.due,
          leftOut: true,
          status,
          daysInStatus,
        });
        continue;
      }
      outcome = 'not_answered';
      goodCount = null;
      score = [0, day.due];
    } else {
      // An answered day, or a day that closed partly answered: unanswered questions count as not good (CHK-08).
      unansweredRun = 0;
      outcome = 'scored';
      goodCount = day.good;
      score = [day.good, day.due];
    }

    scores.push(score);
    const good = isGoodDay(score[0], score[1]);
    goodRun = good ? goodRun + 1 : 0;
    const target = targetStatus(scores);
    const before = status;

    if (good && RANK[target] > RANK[status]) {
      status = target;
      goodRun = 0;
    } else if (good && status !== 'on_track' && goodRun >= 2) {
      status = BY_RANK[RANK[status] + 1] as Status;
      goodRun = 0;
    } else if (!good && RANK[target] < RANK[status] && atLeastTwoOfLastThreeNotGood(scores)) {
      status = BY_RANK[RANK[status] - 1] as Status;
    }

    daysInStatus = nextCount(status !== before);
    results.push({
      date: day.date,
      outcome,
      good: goodCount,
      due: day.due,
      leftOut: false,
      status,
      daysInStatus,
    });
  }

  return results;
}
