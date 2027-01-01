import { saveSubscription } from '@goal-tracker/db';
import type { NextRequest } from 'next/server';
import { hasSession } from '../../../../src/auth/guard';
import { getDb } from '../../../../src/db';
import { reply } from '../../../../src/reply';

const ROUTE = '/api/push/subscriptions';
const text = (value: unknown, max: number): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= max;

/** Saves the phone's push subscription, replacing one with the same endpoint (NTF-05). Nothing in it is logged (QLT-11). */
export async function POST(request: NextRequest) {
  if (!(await hasSession(request))) return reply(ROUTE, 401);
  const body = (await request.json().catch(() => null)) as {
    endpoint?: unknown;
    keys?: { p256dh?: unknown; auth?: unknown };
  } | null;
  const { endpoint, keys } = body ?? {};
  if (!text(endpoint, 2048) || !endpoint.startsWith('https://') || !text(keys?.p256dh, 256) || !text(keys?.auth, 256)) {
    return reply(ROUTE, 400);
  }
  await saveSubscription(getDb(), { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } });
  return reply(ROUTE, 201);
}
