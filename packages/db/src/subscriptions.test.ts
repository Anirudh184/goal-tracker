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
    expect(await pushHealth(t.db)).toEqual({ phones: 0, didNotArrive: false });
  });

  it('is fine for a phone with no history, and after a success', async () => {
    await saveSubscription(t.db, { endpoint: 'https://push.example/1', keys });
    expect(await pushHealth(t.db)).toEqual({ phones: 1, didNotArrive: false });
    await recordSuccess(t.db, 'https://push.example/1', at(1));
    expect(await pushHealth(t.db)).toEqual({ phones: 1, didNotArrive: false });
  });

  it('warns when the last attempt failed, and clears after a later success', async () => {
    await saveSubscription(t.db, { endpoint: 'https://push.example/1', keys });
    await recordFailure(t.db, 'https://push.example/1', at(1));
    expect(await pushHealth(t.db)).toEqual({ phones: 1, didNotArrive: true });
    await recordSuccess(t.db, 'https://push.example/1', at(2));
    expect(await pushHealth(t.db)).toEqual({ phones: 1, didNotArrive: false });
    await recordFailure(t.db, 'https://push.example/1', at(3));
    expect(await pushHealth(t.db)).toEqual({ phones: 1, didNotArrive: true });
  });
});
