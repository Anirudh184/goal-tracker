/**
 * Wording helpers for the screens. Each takes the moment and the time zone as arguments and
 * reads no clock (Constitution III).
 */
import { addDays, todayInZone } from '@goal-tracker/core';
import { dayMonth } from './checkin/resultLine';

const SECONDS_PER_QUESTION = 5;

/** Whole minutes for a check-in: five seconds a question, rounded up, at least one. */
export function estimate(questionCount: number): number {
  return Math.max(1, Math.ceil((questionCount * SECONDS_PER_QUESTION) / 60));
}

export function estimateText(minutes: number): string {
  return minutes <= 1 ? 'about a minute' : `about ${minutes} minutes`;
}

/** `3 goals · about a minute`. */
export function bannerText(goals: number, minutes: number): string {
  return `${goals} ${goals === 1 ? 'goal' : 'goals'} · ${estimateText(minutes)}`;
}

/** The first scored day is today, or a later day (research.md, Decision 7). */
export function scoringStartText(firstDay: string, today: string): string {
  return firstDay === today ? 'Scoring starts tonight.' : `Scoring starts on ${dayMonth(firstDay)}.`;
}

/** `7:05 AM` from `07:05` or `07:05:00`. The short form drops `:00`, so `11 PM`. */
export function timeText(time: string, options: { short?: boolean } = {}): string {
  const [hours = '0', minutes = '00'] = time.split(':');
  const hour = Number(hours);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const clock = hour % 12 === 0 ? 12 : hour % 12;
  return options.short && minutes === '00' ? `${clock} ${suffix}` : `${clock}:${minutes} ${suffix}`;
}

/** The clock time of a moment in the owner's zone, as `11:00 PM`. */
function clockIn(moment: Date, zone: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hourCycle: 'h12',
    timeZone: zone,
  }).formatToParts(moment);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('hour')}:${get('minute')} ${get('dayPeriod').toUpperCase()}`;
}

/** `today at 11:00 PM`, `yesterday at 11:00 PM` or `on 30 December at 11:00 PM`. Null with none. */
export function lastMessageText(at: Date | null, now: Date, zone: string): string | null {
  if (!at) return null;
  const day = todayInZone(at, zone);
  const today = todayInZone(now, zone);
  const when =
    day === today ? 'today' : day === addDays(today, -1) ? 'yesterday' : `on ${dayMonth(day)}`;
  return `${when} at ${clockIn(at, zone)}`;
}

/** `Saturday, 2 January`. */
export function dateHeading(date: string): string {
  const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' }).format(
    new Date(`${date}T00:00:00Z`),
  );
  return `${weekday}, ${dayMonth(date)}`;
}
