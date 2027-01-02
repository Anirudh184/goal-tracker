import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { pushHealth, recordFailure, recordSuccess, saveSubscription } from './subscriptions.js';
import { connectTestDb } from './testing/db.js';

const t = connectTestDb();
afterAll(() => t.close());
beforeEach(() => t.reset());

const keys = { p256dh: 'p', auth: 'a' };
const at = (minute: number) => new Date(Date.UTC(2026, 11, 18, 12, minute));

// NTF-06: "no phone connected" and "didn't arrive"
describe('pushHealth', () => {
  it('reports no phone when there are no subscriptions', async () => {
    expect(await pushHealth(t.db)).toEqual({ phones: 0, didNotArrive: false, lastSuccessAt: null });
  });

  it('is fine for a phone with no history, and after a success', async () => {
    await saveSubscription(t.db, { endpoint: 'https://push.example/1', keys });
    expect(await pushHealth(t.db)).toEqual({ phones: 1, didNotArrive: false, lastSuccessAt: null });
    await recordSuccess(t.db, 'https://push.example/1', at(1));
    expect(await pushHealth(t.db)).toEqual({ phones: 1, didNotArrive: false, lastSuccessAt: at(1) });
  });

  it('warns when the last attempt failed, and clears after a later success', async () => {
    await saveSubscription(t.db, { endpoint: 'https://push.example/1', keys });
    await recordFailure(t.db, 'https://push.example/1', at(1));
    expect(await pushHealth(t.db)).toEqual({ phones: 1, didNotArrive: true, lastSuccessAt: null });
    await recordSuccess(t.db, 'https://push.example/1', at(2));
    expect(await pushHealth(t.db)).toEqual({ phones: 1, didNotArrive: false, lastSuccessAt: at(2) });
    await recordFailure(t.db, 'https://push.example/1', at(3));
    expect(await pushHealth(t.db)).toEqual({ phones: 1, didNotArrive: true, lastSuccessAt: at(2) });
  });

  it('reports the latest success across phones (research.md, Decision 11)', async () => {
    await saveSubscription(t.db, { endpoint: 'https://push.example/1', keys });
    await saveSubscription(t.db, { endpoint: 'https://push.example/2', keys });
    await recordSuccess(t.db, 'https://push.example/1', at(5));
    await recordSuccess(t.db, 'https://push.example/2', at(9));
    expect((await pushHealth(t.db)).lastSuccessAt).toEqual(at(9));
  });
});
