import type { DayInput, Status } from '../status.js';

/** A day's score as [good answers, due questions], or null for an unanswered day. */
export type Score = readonly [good: number, due: number] | null;

const DUE_FOR_UNANSWERED = 4;

/** Builds closed scheduled days, one per score, on consecutive dates. */
export function closedDays(scores: readonly Score[]): DayInput[] {
  return scores.map((score, i) => {
    const date = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
    if (score === null) {
      return { date, open: false, due: DUE_FOR_UNANSWERED, answered: 0, good: 0 };
    }
    const [good, due] = score;
    return { date, open: false, due, answered: due, good };
  });
}

export const on: Status = 'on_track';
export const slip: Status = 'slipping';
export const off: Status = 'off_track';

/** Repeats a value, for the "On track ×8" style in the test vectors. */
export function times<T>(n: number, value: T): T[] {
  return Array.from({ length: n }, () => value);
}
