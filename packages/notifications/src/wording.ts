/**
 * What the phone shows (NTF-01, NTF-04, Constitution VII). The words streak, broken, failed,
 * lost and missed are never used, and a test scans this file.
 */

export type NotificationKind = 'evening';

/** What the service worker needs: text, a fixed tag, and where a tap goes. */
export interface Payload {
  title: string;
  body: string;
  /** Fixed per kind, date and goal, so a resend replaces the first copy (TEC-06). */
  tag: string;
  /** Absolute from the worker, relative from the web app. */
  url: string;
}

const WORDS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];

/** "Two goals to answer." Spelled out up to nine, digits from ten. */
export function eveningWording(goals: number): { title: string; body: string } {
  const count = goals < 10 ? (WORDS[goals] ?? String(goals)) : String(goals);
  return {
    title: `${count} ${goals === 1 ? 'goal' : 'goals'} to answer.`,
    body: 'It takes about a minute.',
  };
}

export function testWording(): { title: string; body: string } {
  return { title: 'Test message', body: 'If you can read this, reminders will reach you.' };
}

/** The check-in for the date the reminder was sent for (CHK-06). */
export function eveningLink(appUrl: string, date: string): string {
  return `${appUrl.replace(/\/+$/, '')}/check-in?date=${date}`;
}

/** The same kind, date and goal always give the same tag (NTF-04). */
export function tagFor(kind: NotificationKind, date: string, goalId?: string): string {
  return goalId ? `${kind}-${date}-${goalId}` : `${kind}-${date}`;
}
