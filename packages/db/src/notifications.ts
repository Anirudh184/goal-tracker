/**
 * Queued messages (TEC-07, NTF-03, NTF-04). Sending claims the row first, then sends, then
 * marks it. A claim older than two minutes may be retried.
 */
import { and, asc, eq, isNull, lt, lte, or } from 'drizzle-orm';
import type { Db } from './client.js';
import { notifications, pushSubscriptions, users } from './schema.js';

export type NotificationRow = typeof notifications.$inferSelect;

const CLAIM_MINUTES = 2;
const LATE_MINUTES = 60;
const minutesBefore = (now: Date, minutes: number) => new Date(now.getTime() - minutes * 60_000);

/** Creates the combined evening reminder for a date. Null when it already exists. */
export async function createDueEvening(db: Db, date: string, dueAt: Date): Promise<string | null> {
  const [owner] = await db.select({ id: users.id }).from(users);
  if (!owner) throw new Error('the owner row is missing: run pnpm db:migrate');
  const [row] = await db
    .insert(notifications)
    .values({ userId: owner.id, goalId: null, kind: 'evening', date, dueAt })
    .onConflictDoNothing()
    .returning({ id: notifications.id });
  return row?.id ?? null;
}

/** Rows that are due and have no result yet. They may still be claimed by someone else. */
export async function listDue(db: Db, now: Date): Promise<NotificationRow[]> {
  return db
    .select()
    .from(notifications)
    .where(and(lte(notifications.dueAt, now), isNull(notifications.result)))
    .orderBy(asc(notifications.dueAt));
}

/** One statement, so of two callers at the same moment only one gets the row. */
export async function claim(db: Db, id: string, now: Date): Promise<NotificationRow | null> {
  const [row] = await db
    .update(notifications)
    .set({ claimedAt: now })
    .where(
      and(
        eq(notifications.id, id),
        isNull(notifications.result),
        or(isNull(notifications.claimedAt), lt(notifications.claimedAt, minutesBefore(now, CLAIM_MINUTES))),
      ),
    )
    .returning();
  return row ?? null;
}

export async function markSent(
  db: Db,
  id: string,
  result: 'sent' | 'no_phone' | 'error',
  wording: string,
  now: Date,
): Promise<void> {
  await db.update(notifications).set({ result, wording, sentAt: now }).where(eq(notifications.id, id));
}

/** A message more than 60 minutes late is dropped, not sent (NTF-03). Returns how many. */
export async function expireLate(db: Db, now: Date): Promise<number> {
  const rows = await db
    .update(notifications)
    .set({ result: 'expired' })
    .where(and(isNull(notifications.result), lt(notifications.dueAt, minutesBefore(now, LATE_MINUTES))))
    .returning({ id: notifications.id });
  return rows.length;
}

/** For a row that no longer needs sending, such as when every goal got answered. */
export async function dropNotification(db: Db, id: string): Promise<void> {
  await db.delete(notifications).where(eq(notifications.id, id));
}

/** The push service said the phone is gone (404 or 410). */
export async function removeSubscription(db: Db, endpoint: string): Promise<void> {
  await db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint));
}
