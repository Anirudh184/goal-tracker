import { now } from '@goal-tracker/db/clock';
import type { NextRequest } from 'next/server';
import { checkPassword } from '../../../src/auth/password';
import { check, clear, clientAddress, recordFailure } from '../../../src/auth/rateLimit';
import {
  fingerprintOf,
  SESSION_COOKIE,
  sessionCookieOptions,
  signSession,
} from '../../../src/auth/session';
import { reply } from '../../../src/reply';

const ROUTE = '/api/session';

/** Signs in (QLT-01). The answer never says whether a password exists. */
export async function POST(request: NextRequest) {
  const body: unknown = await request.json().catch(() => null);
  const password = (body as { password?: unknown } | null)?.password;
  if (typeof password !== 'string') return reply(ROUTE, 400);

  const moment = now(request.headers.get('x-test-now'));
  const address = clientAddress(request);
  const allowed = check(address, moment);
  if (!allowed.allowed) return reply(ROUTE, 429, { retryAfterSeconds: allowed.retryAfterSeconds });
  // Counted before the slow password check, so tries sent at once cannot pass the limit (QLT-13).
  recordFailure(address, moment);

  const checked = await checkPassword(password);
  if (checked.result !== 'ok') return reply(ROUTE, 401);

  clear(address);
  const response = reply(ROUTE, 200, { ok: true });
  response.cookies.set(
    SESSION_COOKIE,
    signSession(fingerprintOf(checked.passwordHash), moment),
    sessionCookieOptions,
  );
  return response;
}

/** Signs this phone out (QLT-02). */
export async function DELETE() {
  const response = reply(ROUTE, 204);
  response.cookies.set(SESSION_COOKIE, '', { ...sessionCookieOptions, maxAge: 0 });
  return response;
}
