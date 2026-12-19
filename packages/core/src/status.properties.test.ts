import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { computeStatus, isGoodDay, type DayResult, type Status } from './status.js';
import { closedDays, type Score } from './testing/days.js';

// Properties from "Status rules" in docs/requirements.md (STA-01).
// Day kinds on a four-question goal: bad, minimum only, full, or not answered.
const KINDS: Score[] = [[0, 4], [1, 4], [4, 4], null];
const RANK: Record<Status, number> = { off_track: 0, slipping: 1, on_track: 2 };

const isScoredGood = (d: DayResult): boolean =>
  d.outcome === 'scored' && d.good !== null && isGoodDay(d.good, d.due);
const isScoredBad = (d: DayResult): boolean =>
  d.outcome === 'scored' && d.good !== null && !isGoodDay(d.good, d.due);

/** Returns a description of the first property the pattern breaks, or null. */
function violation(pattern: readonly Score[]): string | null {
  const days = computeStatus(closedDays(pattern));
  let previous: Status = 'on_track';
  for (let i = 0; i < days.length; i++) {
    const day = days[i]!;
    const now = RANK[day.status];
    const before = RANK[previous];

    if (before - now > 1) return `fell more than one level at day ${i}`;
    if (isScoredGood(day) && now < before) return `a good day lowered the status at day ${i}`;
    if (day.outcome === 'not_answered' && now > before) {
      return `an unanswered day raised the status at day ${i}`;
    }
    if (isScoredBad(day) && now > before) return `a bad day raised the status at day ${i}`;
    if (day.leftOut && now !== before) return `the first unanswered day changed the status at day ${i}`;
    if (i >= 2 && isScoredBad(day) && isScoredGood(days[i - 1]!) && isScoredGood(days[i - 2]!) && now < before) {
      return `a bad day after two good days lowered the status at day ${i}`;
    }
    if (i >= 3 && [0, 1, 2, 3].every((k) => isScoredGood(days[i - k]!)) && day.status !== 'on_track') {
      return `four good days in a row did not end on track at day ${i}`;
    }
    previous = day.status;
  }
  return null;
}

describe('status properties (STA-01)', () => {
  it('hold for all 262,144 nine-day patterns of bad, minimum-only, full and unanswered days', () => {
    const total = KINDS.length ** 9;
    expect(total).toBe(262_144);
    const pattern: Score[] = Array.from({ length: 9 }, () => KINDS[0]!);
    for (let n = 0; n < total; n++) {
      let rest = n;
      for (let i = 0; i < 9; i++) {
        pattern[i] = KINDS[rest % KINDS.length]!;
        rest = Math.floor(rest / KINDS.length);
      }
      const problem = violation(pattern);
      if (problem !== null) {
        throw new Error(`${problem}: ${JSON.stringify(pattern)}`);
      }
    }
  });

  it('also hold for longer random patterns (fast-check reports a shrunk case on failure)', () => {
    fc.assert(
      fc.property(fc.array(fc.constantFrom(...KINDS), { minLength: 1, maxLength: 40 }), (pattern) => {
        expect(violation(pattern)).toBeNull();
      }),
      { numRuns: 3000 },
    );
  });
});
