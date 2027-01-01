import { isCalendarDate, todayInZone } from '@goal-tracker/core';
import { closeDueDays, getCheckInState, getOwner } from '@goal-tracker/db';
import { now } from '@goal-tracker/db/clock';
import type { NextRequest } from 'next/server';
import { hasSession } from '../../../src/auth/guard';
import { getDb } from '../../../src/db';
import { reply } from '../../../src/reply';

const ROUTE = '/api/check-in';

/** The goals due on a date, with their questions and saved answers (CHK-01, CHK-06). */
export async function GET(request: NextRequest) {
  if (!(await hasSession(request))) return reply(ROUTE, 401);
  const moment = now(request.headers.get('x-test-now'));
  const db = getDb();
  const owner = await getOwner(db);
  const date = request.nextUrl.searchParams.get('date') ?? todayInZone(moment, owner.timeZone);
  if (!isCalendarDate(date)) return reply(ROUTE, 400);
  await closeDueDays(db, moment, owner);
  return reply(ROUTE, 200, await getCheckInState(db, date, moment));
}
