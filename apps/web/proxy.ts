import { now } from '@goal-tracker/db/clock';
import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, sessionCookieOptions, signSession, verifySession } from './src/auth/session';

/**
 * A cheap first check of signature and expiry (QLT-03). It never touches the database, so
 * pages and routes check the fingerprint themselves. Each use re-issues the cookie, which
 * keeps a phone signed in for 90 days from last use (QLT-02).
 */
export function proxy(request: NextRequest) {
  const moment = now(request.headers.get('x-test-now'));
  const session = verifySession(request.cookies.get(SESSION_COOKIE)?.value, moment);
  if (!session) {
    return request.nextUrl.pathname.startsWith('/api/')
      ? new NextResponse(null, { status: 401 })
      : NextResponse.redirect(new URL('/login', request.url));
  }
  const response = NextResponse.next();
  response.cookies.set(SESSION_COOKIE, signSession(session.fingerprint, moment), sessionCookieOptions);
  return response;
}

export const config = {
  // These carry no data. Everything else needs a session.
  matcher: [
    '/((?!login$|api/session$|api/health$|_next/static|_next/image|sw\\.js$|manifest\\.webmanifest$|icons/|favicon\\.ico$).*)',
  ],
};
