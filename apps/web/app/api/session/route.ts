import { now } from '@goal-tracker/db/clock';
import { NextResponse, type NextRequest } from 'next/server';
import { checkPassword } from '../../../src/auth/password';
import { check, clear, clientAddress, recordFailure } from '../../../src/auth/rateLimit';
import {
  fingerprintOf,
  SESSION_COOKIE,
  sessionCookieOptions,
  signSession,
} from '../../../src/auth/session';
import { log } from '../../../src/logger';

const ROUTE = '/api/session';

function reply(status: number, body?: object) {
  log({ event: 'request', route: ROUTE, status });
  return body ? NextResponse.json(body, { status }) : new NextResponse(null, { status });
}

/** Signs in (QLT-01). The answer never says whether a password exists. */
export async function POST(request: NextRequest) {
  const body: unknown = await request.json().catch(() => null);
  const password = (body as { password?: unknown } | null)?.password;
  if (typeof password !== 'string') return reply(400);

  const moment = now(request.headers.get('x-test-now'));
  const address = clientAddress(request);
  const allowed = check(address, moment);
  if (!allowed.allowed) return reply(429, { retryAfterSeconds: allowed.retryAfterSeconds });
  // Counted before the slow password check, so tries sent at once cannot pass the limit (QLT-13).
  recordFailure(address, moment);

  const checked = await checkPassword(password);
  if (checked.result !== 'ok') return reply(401);

  clear(address);
  const response = reply(200, { ok: true });
  response.cookies.set(
    SESSION_COOKIE,
    signSession(fingerprintOf(checked.passwordHash), moment),
    sessionCookieOptions,
  );
  return response;
}

/** Signs this phone out (QLT-02). */
export async function DELETE() {
  const response = reply(204);
  response.cookies.set(SESSION_COOKIE, '', { ...sessionCookieOptions, maxAge: 0 });
  return response;
}
