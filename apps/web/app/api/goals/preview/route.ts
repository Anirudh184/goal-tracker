import { now } from '@goal-tracker/db/clock';
import type { NextRequest } from 'next/server';
import { hasSession } from '../../../../src/auth/guard';
import { checkGoalText } from '../../../../src/goals/check';
import { reply } from '../../../../src/reply';

const ROUTE = '/api/goals/preview';

/** Checks a goal and shows what would be saved. Saves nothing (GOAL-03, GOAL-05). */
export async function POST(request: NextRequest) {
  if (!(await hasSession(request))) return reply(ROUTE, 401);
  const body: unknown = await request.json().catch(() => null);
  const text = (body as { text?: unknown } | null)?.text;
  if (typeof text !== 'string') return reply(ROUTE, 400);
  return reply(ROUTE, 200, await checkGoalText(text, now(request.headers.get('x-test-now'))));
}
