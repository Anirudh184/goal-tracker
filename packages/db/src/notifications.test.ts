import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import {
  claim,
  createDueEvening,
  dropNotification,
  expireLate,
  listDue,
  markSent,
  removeSubscription,
} from './notifications.js';
import { notifications, pushSubscriptions } from './schema.js';
import { connectTestDb } from './testing/db.js';
import { saveSubscription, listSubscriptions } from './subscriptions.js';

const t = connectTestDb();
afterAll(() => t.close());
beforeEach(() => t.reset());

const DUE = new Date('2026-12-18T23:00:00+05:30');
const later = (minutes: number) => new Date(DUE.getTime() + minutes * 60_000);

// NTF-03, NTF-04, TEC-07
describe('createDueEvening', () => {
  it('creates one combined reminder per date, however often it is called', async () => {
    const first = await createDueEvening(t.db, '2026-12-18', DUE);
    expect(first).toEqual(expect.any(String));
    expect(await createDueEvening(t.db, '2026-12-18', DUE)).toBeNull();
    expect(await t.db.select().from(notifications)).toHaveLength(1);
    expect(await createDueEvening(t.db, '2026-12-19', later(1440))).toEqual(expect.any(String));
  });
});

describe('claim', () => {
  it('gives the row to exactly one of two claimers at the same moment', async () => {
    const id = (await createDueEvening(t.db, '2026-12-18', DUE)) as string;
    const results = await Promise.all([claim(t.db, id, later(0)), claim(t.db, id, later(0))]);
    expect(results.filter(Boolean)).toHaveLength(1);
  });

  it('lets a claim older than two minutes be retried, and not a fresher one', async () => {
    const id = (await createDueEvening(t.db, '2026-12-18', DUE)) as string;
    expect(await claim(t.db, id, later(0))).not.toBeNull();
    expect(await claim(t.db, id, later(1))).toBeNull();
    expect(await claim(t.db, id, later(3))).not.toBeNull();
  });

  it('never gives out a row that already has a result', async () => {
    const id = (await createDueEvening(t.db, '2026-12-18', DUE)) as string;
    await claim(t.db, id, later(0));
    await markSent(t.db, id, 'sent', 'Two goals to answer.', later(0));
    expect(await claim(t.db, id, later(10))).toBeNull();
    const [row] = await t.db.select().from(notifications).where(eq(notifications.id, id));
    expect(row).toMatchObject({ result: 'sent', wording: 'Two goals to answer.' });
    expect(row?.sentAt).toEqual(later(0));
  });
});

describe('listDue and expireLate', () => {
  it('lists rows that are due and have no result yet', async () => {
    await createDueEvening(t.db, '2026-12-18', DUE);
    expect(await listDue(t.db, later(-1))).toHaveLength(0);
    expect(await listDue(t.db, later(0))).toHaveLength(1);
  });

  it('marks a row more than 60 minutes late as expired, and not one 59 minutes late', async () => {
    const id = (await createDueEvening(t.db, '2026-12-18', DUE)) as string;
    expect(await expireLate(t.db, later(59))).toBe(0);
    expect(await expireLate(t.db, later(61))).toBe(1);
    const [row] = await t.db.select().from(notifications).where(eq(notifications.id, id));
    expect(row?.result).toBe('expired');
    expect(await claim(t.db, id, later(61))).toBeNull();
    expect(await listDue(t.db, later(61))).toHaveLength(0);
  });

  it('can drop a row that no longer needs sending', async () => {
    const id = (await createDueEvening(t.db, '2026-12-18', DUE)) as string;
    await dropNotification(t.db, id);
    expect(await t.db.select().from(notifications)).toHaveLength(0);
  });
});

describe('subscriptions', () => {
  const keys = { p256dh: 'p', auth: 'a' };

  it('replaces a subscription with the same endpoint', async () => {
    await saveSubscription(t.db, { endpoint: 'https://push.example/1', keys });
    await saveSubscription(t.db, { endpoint: 'https://push.example/1', keys: { p256dh: 'p2', auth: 'a2' } });
    const list = await listSubscriptions(t.db);
    expect(list).toHaveLength(1);
    expect(list[0]?.keys).toEqual({ p256dh: 'p2', auth: 'a2' });
  });

  it('deletes an expired subscription', async () => {
    await saveSubscription(t.db, { endpoint: 'https://push.example/1', keys });
    await removeSubscription(t.db, 'https://push.example/1');
    expect(await t.db.select().from(pushSubscriptions)).toHaveLength(0);
  });
});
