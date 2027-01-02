/** The line shown after each goal (CHK-09). Its words are in copy.ts. */
import { copy } from '../copy';

export type Status = 'on_track' | 'slipping' | 'off_track';

export interface ResultInput {
  good: number;
  due: number;
  status: Status;
  previousStatus: Status;
  /** Null after a good day. */
  nextStep: string | null;
  date: string;
  today: string;
}

const RANK: Record<Status, number> = { off_track: 0, slipping: 1, on_track: 2 };

/** `20 December`. */
export function dayMonth(date: string): string {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(
    new Date(`${date}T00:00:00Z`),
  );
}

/** "Did you read?" becomes "read.". Any other question is shown as written. */
export function smallStep(question: string): string {
  const rest = /^did you (.+?)\??$/i.exec(question)?.[1];
  return rest ? `${rest.replace(/\.+$/, '')}.` : question;
}

export interface ResultParts {
  score: string;
  /** "Still on track.", "Moved up to slipping." and so on. */
  change: string;
  /** "Tomorrow's small step: ..." after a day that was not good, else null. */
  step: string | null;
}

/** The result line in its parts, so a card can lay them out (CHK-09). */
export function resultParts(input: ResultInput): ResultParts {
  const { good, due, status, previousStatus, nextStep, date, today } = input;
  const past = date < today;
  const label = copy.status[status].toLowerCase();
  const words = copy.result;

  let change: string;
  if (RANK[status] > RANK[previousStatus]) change = words.movedUp(label);
  else if (RANK[status] < RANK[previousStatus]) change = words.now(label);
  else if (nextStep !== null && status === 'on_track') change = words.oneBadDay;
  else change = words.still(label);

  return {
    score: past ? words.scoreOn(good, due, dayMonth(date)) : words.scoreToday(good, due),
    change,
    step: nextStep === null ? null : past ? words.todayStep(nextStep) : words.tomorrowStep(nextStep),
  };
}

export function resultLine(input: ResultInput): string {
  const { score, change, step } = resultParts(input);
  return [score, change, step].filter((part) => part !== null).join(' ');
}
