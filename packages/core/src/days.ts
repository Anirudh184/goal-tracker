/** Question, schedule and dot rules (STA-05, DSH-03, TEC-03). Pure, with no clock or database. */
import { DateTime } from 'luxon';
import type { DayResult } from './status.js';
import { isGoodDay } from './status.js';

export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

const WEEKDAYS: readonly Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export interface QuestionRow {
  id: string;
  position: number;
  isMinimum: boolean;
  /** Null means every active day. */
  weekdays: readonly Weekday[] | null;
  activeFrom: string;
  /** Null while the question is current. */
  activeTo: string | null;
}

export interface Schedule {
  trackingStart: string;
  endDate: string;
  activeDays: readonly Weekday[];
}

export type DotKind = 'good' | 'not_good' | 'not_answered' | 'still_open' | 'not_scheduled';

export interface Dot {
  date: string;
  kind: DotKind;
}

/** The weekday of a calendar date. */
export function weekdayOf(date: string): Weekday {
  const index = DateTime.fromISO(date, { zone: 'utc' }).weekday - 1;
  return WEEKDAYS[index] as Weekday;
}

/** The questions due on a date, in order of position. */
export function dueQuestions(questions: readonly QuestionRow[], date: string): QuestionRow[] {
  const weekday = weekdayOf(date);
  return questions
    .filter(
      (q) =>
        q.activeFrom <= date &&
        (q.activeTo === null || q.activeTo >= date) &&
        (q.weekdays === null || q.weekdays.includes(weekday)),
    )
    .sort((a, b) => a.position - b.position);
}

function isScheduled(date: string, schedule: Schedule): boolean {
  return (
    date >= schedule.trackingStart &&
    date <= schedule.endDate &&
    schedule.activeDays.includes(weekdayOf(date))
  );
}

/** Dates from tracking start to the end date, both included, on active weekdays only. */
export function scheduledDays(
  trackingStart: string,
  endDate: string,
  activeDays: readonly Weekday[],
): string[] {
  const dates: string[] = [];
  const schedule: Schedule = { trackingStart, endDate, activeDays };
  let day = DateTime.fromISO(trackingStart, { zone: 'utc' });
  const last = DateTime.fromISO(endDate, { zone: 'utc' });
  while (day <= last) {
    const date = day.toISODate() as string;
    if (isScheduled(date, schedule)) dates.push(date);
    day = day.plus({ days: 1 });
  }
  return dates;
}

/** The last 14 calendar days ending today, oldest first (DSH-03). */
export function dotWindow(
  today: string,
  schedule: Schedule,
  results: readonly DayResult[],
): Dot[] {
  const byDate = new Map(results.map((r) => [r.date, r]));
  const end = DateTime.fromISO(today, { zone: 'utc' });
  return Array.from({ length: 14 }, (_, i) => {
    const date = end.minus({ days: 13 - i }).toISODate() as string;
    if (!isScheduled(date, schedule)) return { date, kind: 'not_scheduled' as const };
    const result = byDate.get(date);
    if (!result || result.outcome === 'open') return { date, kind: 'still_open' as const };
    if (result.outcome === 'not_answered') return { date, kind: 'not_answered' as const };
    const good = result.good !== null && isGoodDay(result.good, result.due);
    return { date, kind: good ? ('good' as const) : ('not_good' as const) };
  });
}
