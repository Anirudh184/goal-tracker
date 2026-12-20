import { isCalendarDate } from '@goal-tracker/core';
import { saveAnswer } from '@goal-tracker/db';
import { now } from '@goal-tracker/db/clock';
import type { NextRequest } from 'next/server';
import { hasSession } from '../../../../../../../src/auth/guard';
import { dayView } from '../../../../../../../src/checkin/view';
import { getDb } from '../../../../../../../src/db';
import { reply } from '../../../../../../../src/reply';

const ROUTE = '/api/check-ins/[goal]/[date]/answers/[question]';

interface Context {
  params: Promise<{ goal: string; date: string; question: string }>;
}

/** One tap (CHK-02, CHK-03). Sending it again, or a new value, is safe: the latest wins. */
export async function PUT(request: NextRequest, { params }: Context) {
  if (!(await hasSession(request))) return reply(ROUTE, 401);
  const value = ((await request.json().catch(() => null)) as { value?: unknown } | null)?.value;
  const { goal, date, question } = await params;
  if (typeof value !== 'boolean' || !isCalendarDate(date)) return reply(ROUTE, 400);

  const moment = now(request.headers.get('x-test-now'));
  const saved = await saveAnswer(getDb(), goal, date, question, value, moment);
  if (saved.kind === 'closed') return reply(ROUTE, 409, { closed: true });
  if (saved.kind === 'not_found') return reply(ROUTE, 404);
  return reply(ROUTE, 200, dayView(saved.day));
}
