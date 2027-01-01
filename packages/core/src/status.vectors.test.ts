import { describe, expect, it } from 'vitest';
import { computeStatus } from './status.js';
import { closedDays, off, on, slip, times, type Score } from './testing/days.js';

// Test vectors from "Status rules" in docs/requirements.md (STA-01).
const q = (good: number, due: number): Score => [good, due];
const threeQuarters = q(3, 4);
const full = q(4, 4);
const zero = q(0, 4);
const twoThirds = q(2, 3);

const vectors: { name: string; scores: Score[]; statuses: string[] }[] = [
  {
    name: 'One bad day',
    scores: [...times(5, threeQuarters), zero, twoThirds, threeQuarters],
    statuses: times(8, on),
  },
  {
    name: 'Slump and recovery',
    scores: [...times(5, threeQuarters), zero, zero, zero, twoThirds, threeQuarters, threeQuarters, threeQuarters],
    statuses: [...times(6, on), slip, off, off, slip, slip, on],
  },
  {
    name: 'Unanswered nights',
    scores: [...times(5, full), null, null, null, twoThirds, full],
    statuses: [...times(7, on), slip, slip, on],
  },
  {
    name: 'Bad start',
    scores: [zero, zero, zero, twoThirds, threeQuarters, threeQuarters],
    statuses: [on, slip, off, off, slip, slip],
  },
  {
    name: 'Minimum only',
    scores: [q(1, 4), twoThirds, q(1, 4), twoThirds, q(1, 4), twoThirds, q(1, 4), twoThirds],
    statuses: [...times(2, on), ...times(6, slip)],
  },
  {
    name: 'Unanswered night ends a run',
    scores: [zero, zero, zero, twoThirds, null, twoThirds],
    statuses: [on, slip, off, off, off, off],
  },
];

describe('computeStatus test vectors (STA-01)', () => {
  for (const v of vectors) {
    it(v.name, () => {
      const result = computeStatus(closedDays(v.scores));
      expect(result.map((d) => d.status)).toEqual(v.statuses);
    });
  }
});

describe('days in status (STA-06)', () => {
  it('counts from the day that set the status, both ends included', () => {
    const result = computeStatus(
      closedDays([...times(5, threeQuarters), zero, zero, zero, twoThirds, threeQuarters, threeQuarters, threeQuarters]),
    );
    // On track from the first scored day for 6 days, then each change restarts the count at 1.
    expect(result.map((d) => d.daysInStatus)).toEqual([1, 2, 3, 4, 5, 6, 1, 1, 2, 1, 2, 1]);
  });

  it('is New (null) before the first scored or closed day', () => {
    const [open] = computeStatus([{ date: '2026-01-01', open: true, due: 4, answered: 0, good: 0 }]);
    expect(open?.daysInStatus).toBeNull();
    expect(open?.outcome).toBe('open');
  });

  it('counts the left-out first unanswered day as a closed day', () => {
    const result = computeStatus(closedDays([null, threeQuarters]));
    expect(result.map((d) => d.daysInStatus)).toEqual([1, 2]);
  });
});

describe('which days are scored (CHK-07, CHK-08)', () => {
  it('scores an open day as soon as every due question is answered', () => {
    const [day] = computeStatus([{ date: '2026-01-01', open: true, due: 4, answered: 4, good: 3 }]);
    expect(day).toMatchObject({ outcome: 'scored', good: 3, due: 4 });
  });

  it('skips an open day that is not yet an answered day', () => {
    const days = [
      ...closedDays([threeQuarters, threeQuarters]),
      { date: '2026-01-03', open: true, due: 4, answered: 2, good: 2 },
    ];
    const result = computeStatus(days);
    expect(result[2]).toMatchObject({ outcome: 'open', status: 'on_track', leftOut: false });
  });

  it('scores a day that closes partly answered with the rest counted as not good', () => {
    const [day] = computeStatus([{ date: '2026-01-01', open: false, due: 4, answered: 2, good: 2 }]);
    expect(day).toMatchObject({ outcome: 'scored', good: 2, due: 4 });
  });

  it('marks a day that closes with no answers as not answered', () => {
    const [day] = computeStatus([{ date: '2026-01-01', open: false, due: 4, answered: 0, good: 0 }]);
    expect(day).toMatchObject({ outcome: 'not_answered', good: null, leftOut: true });
  });

  it('leaves out only the first unanswered day in a row, and the rest count as a score of 0', () => {
    const result = computeStatus(closedDays([full, null, null, null]));
    expect(result.map((d) => d.leftOut)).toEqual([false, true, false, false]);
    expect(result[2]).toMatchObject({ outcome: 'not_answered', good: null, due: 4, leftOut: false });
  });
});

describe('days that are not scheduled (STA-05)', () => {
  it('does not break a run of good days when days between are not scheduled', () => {
    // Callers pass scheduled days only, so two good days on Monday and Wednesday are consecutive.
    const result = computeStatus(closedDays([zero, zero, zero, twoThirds, twoThirds]));
    expect(result.map((d) => d.status)).toEqual([on, slip, off, off, slip]);
  });
});
