import { getOwner } from '@goal-tracker/db';
import { now } from '@goal-tracker/db/clock';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getDb } from '../db';
import { fingerprintOf, SESSION_COOKIE, verifySession } from './session';

/**
 * The real gate, called by every signed-in page: signature, expiry, then the fingerprint
 * against the password hash in the database (QLT-03, QLT-12). `proxy.ts` is only a first pass.
 */
export async function requireSession(): Promise<void> {
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = verifySession(cookie, now((await headers()).get('x-test-now')));
  if (session) {
    const { passwordHash } = await getOwner(getDb());
    if (passwordHash && session.fingerprint === fingerprintOf(passwordHash)) return;
  }
  redirect('/login');
}
