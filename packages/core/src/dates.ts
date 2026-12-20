/**
 * Date rules (TEC-03, TEC-08). Every function takes "now" and the time zone as
 * arguments, so tests can set any moment. Calendar dates are `YYYY-MM-DD`
 * strings in the owner's time zone.
 */
import { DateTime } from 'luxon';

function parseTime(time: string): { hour: number; minute: number } {
  const [hour, minute] = time.split(':').map(Number);
  return { hour: hour ?? 0, minute: minute ?? 0 };
}

function dateAt(date: string, zone: string): DateTime {
  return DateTime.fromISO(date, { zone }).startOf('day');
}

/** The calendar date of an instant in the owner's time zone. */
export function todayInZone(now: Date, timeZone: string): string {
  return DateTime.fromJSDate(now, { zone: timeZone }).toISODate() as string;
}

/**
 * The later of the goal's start date and the day it was added. If it is added
 * after the evening time, the added day is the next day (Terms: tracking start).
 */
export function trackingStart(
  startDate: string,
  addedAt: Date,
  timeZone: string,
  eveningTime: string,
): string {
  const local = DateTime.fromJSDate(addedAt, { zone: timeZone });
  const evening = local.startOf('day').set(parseTime(eveningTime));
  const addedDay = (local > evening ? local.plus({ days: 1 }) : local).toISODate() as string;
  return startDate > addedDay ? startDate : addedDay;
}

/**
 * Three calendar months after the later of the start date and today. A month
 * with no matching day uses its last day, so 30 Nov 2026 gives 28 Feb 2027.
 */
export function defaultEndDate(startDate: string, today: string): string {
  const base = startDate > today ? startDate : today;
  return DateTime.fromISO(base, { zone: 'utc' }).plus({ months: 3 }).toISODate() as string;
}

/**
 * A scheduled day is open from its midnight until the evening time on the next
 * calendar day. At that instant it closes (NTF-02), so the closing moment is not open.
 */
export function isOpen(date: string, now: Date, timeZone: string, eveningTime: string): boolean {
  const opens = dateAt(date, timeZone);
  const closes = opens.plus({ days: 1 }).set(parseTime(eveningTime));
  const instant = now.getTime();
  return instant >= opens.toMillis() && instant < closes.toMillis();
}

/** The instant a scheduled day closes: the evening time on the next calendar day (NTF-02). */
export function closesAt(date: string, timeZone: string, eveningTime: string): Date {
  return dateAt(date, timeZone).plus({ days: 1 }).set(parseTime(eveningTime)).toJSDate();
}

/** "Day N of M", counted from the start date with both ends included (DSH-04). */
export function dayNumber(
  startDate: string,
  endDate: string,
  today: string,
): { day: number; of: number } {
  const start = DateTime.fromISO(startDate, { zone: 'utc' });
  const days = (to: string): number =>
    Math.round(DateTime.fromISO(to, { zone: 'utc' }).diff(start, 'days').days);
  return { day: days(today) + 1, of: days(endDate) + 1 };
}

/** A real date written `YYYY-MM-DD`. */
export function isCalendarDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && DateTime.fromISO(value, { zone: 'utc' }).isValid;
}

/** The calendar date `days` after (or, when negative, before) a date. */
export function addDays(date: string, days: number): string {
  return DateTime.fromISO(date, { zone: 'utc' }).plus({ days }).toISODate() as string;
}
