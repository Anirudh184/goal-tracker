import { listSubscriptions, recordFailure, recordSuccess, removeSubscription } from '@goal-tracker/db';
import { now } from '@goal-tracker/db/clock';
import { sendPush, testWording, type Payload } from '@goal-tracker/notifications';
import type { NextRequest } from 'next/server';
import { hasSession } from '../../../../src/auth/guard';
import { getDb } from '../../../../src/db';
import { reply } from '../../../../src/reply';

const ROUTE = '/api/push/test';

/** Sends the test message to every connected phone (NTF-05, NTF-06). */
export async function POST(request: NextRequest) {
  if (!(await hasSession(request))) return reply(ROUTE, 401);
  const db = getDb();
  const phones = await listSubscriptions(db);
  if (phones.length === 0) return reply(ROUTE, 409, { reason: 'no_phone' });

  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !VAPID_SUBJECT) return reply(ROUTE, 503, { reason: 'not_configured' });
  const vapid = { subject: VAPID_SUBJECT, publicKey: VAPID_PUBLIC_KEY, privateKey: VAPID_PRIVATE_KEY };

  const moment = now(request.headers.get('x-test-now'));
  // The tap opens the dashboard. A relative link works because the app opens it on its own address.
  const payload: Payload = { ...testWording(), tag: 'test-message', url: '/' };
  let delivered = 0;
  for (const phone of phones) {
    const result = await sendPush(phone, payload, vapid);
    if (result === 'sent') {
      delivered += 1;
      await recordSuccess(db, phone.endpoint, moment);
    } else if (result === 'expired') {
      await removeSubscription(db, phone.endpoint);
    } else {
      await recordFailure(db, phone.endpoint, moment);
    }
  }
  return reply(ROUTE, 200, { count: delivered });
}
