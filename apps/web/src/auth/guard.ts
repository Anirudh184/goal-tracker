import { getOwner } from '@goal-tracker/db';
import { now } from '@goal-tracker/db/clock';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { NextRequest } from 'next/server';
import { getDb } from '../db';
import { fingerprintOf, SESSION_COOKIE, verifySession } from './session';

/** Signature, expiry, then the fingerprint against the password hash in the database. */
async function isCurrent(cookie: string | undefined, testNow: string | null): Promise<boolean> {
  const session = verifySession(cookie, now(testNow));
  if (!session) return false;
  const { passwordHash } = await getOwner(getDb());
  return passwordHash !== '' && session.fingerprint === fingerprintOf(passwordHash);
}

/**
 * The real gate, called by every signed-in page (QLT-03, QLT-12). `proxy.ts` is only a
 * first pass.
 */
export async function requireSession(): Promise<void> {
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await isCurrent(cookie, (await headers()).get('x-test-now')))) redirect('/login');
}

/** The same gate for a request. The caller answers 401 with no body when this is false. */
export function hasSession(request: NextRequest): Promise<boolean> {
  return isCurrent(request.cookies.get(SESSION_COOKIE)?.value, request.headers.get('x-test-now'));
}
