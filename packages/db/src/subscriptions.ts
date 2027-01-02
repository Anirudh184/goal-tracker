/** Phone connections (NTF-05, NTF-06). Endpoints and keys are never logged (QLT-11). */
import { asc, eq, max, sql } from 'drizzle-orm';
import type { Db } from './client.js';
import { pushSubscriptions, users } from './schema.js';

export interface SubscriptionInput {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

/** Saves a phone. A second save with the same endpoint replaces the first. */
export async function saveSubscription(db: Db, input: SubscriptionInput): Promise<void> {
  const [owner] = await db.select({ id: users.id }).from(users);
  if (!owner) throw new Error('the owner row is missing: run pnpm db:migrate');
  await db
    .insert(pushSubscriptions)
    .values({ userId: owner.id, endpoint: input.endpoint, keys: input.keys })
    .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: { keys: input.keys } });
}

export async function listSubscriptions(db: Db): Promise<SubscriptionInput[]> {
  const rows = await db.select().from(pushSubscriptions).orderBy(asc(pushSubscriptions.id));
  return rows.map((r) => ({ endpoint: r.endpoint, keys: r.keys as SubscriptionInput['keys'] }));
}

export async function recordSuccess(db: Db, endpoint: string, now: Date): Promise<void> {
  await db.update(pushSubscriptions).set({ lastSuccessAt: now }).where(eq(pushSubscriptions.endpoint, endpoint));
}

export async function recordFailure(db: Db, endpoint: string, now: Date): Promise<void> {
  await db.update(pushSubscriptions).set({ lastFailureAt: now }).where(eq(pushSubscriptions.endpoint, endpoint));
}

export interface PushHealth {
  /** Connected phones. Zero means "no phone connected". */
  phones: number;
  /** The last attempt to a phone failed and nothing has worked since. */
  didNotArrive: boolean;
  /** When a message last reached any phone, or null if none has (settings page). */
  lastSuccessAt: Date | null;
}

export async function pushHealth(db: Db): Promise<PushHealth> {
  const [row] = await db
    .select({
      phones: sql<number>`count(*)::int`,
      bad: sql<number>`count(*) filter (where ${pushSubscriptions.lastFailureAt} is not null
        and (${pushSubscriptions.lastSuccessAt} is null or ${pushSubscriptions.lastFailureAt} > ${pushSubscriptions.lastSuccessAt}))::int`,
      lastSuccessAt: max(pushSubscriptions.lastSuccessAt),
    })
    .from(pushSubscriptions);
  return {
    phones: row?.phones ?? 0,
    didNotArrive: (row?.bad ?? 0) > 0,
    lastSuccessAt: row?.lastSuccessAt ?? null,
  };
}
