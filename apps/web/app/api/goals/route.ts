import { saveGoal } from '@goal-tracker/db';
import { now } from '@goal-tracker/db/clock';
import type { NextRequest } from 'next/server';
import { hasSession } from '../../../src/auth/guard';
import { getDb } from '../../../src/db';
import { checkGoalText } from '../../../src/goals/check';
import { reply } from '../../../src/reply';

const ROUTE = '/api/goals';

/** Saves a goal after the same checks as the preview (GOAL-01, GOAL-03, GOAL-06). */
export async function POST(request: NextRequest) {
  if (!(await hasSession(request))) return reply(ROUTE, 401);
  const body = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const { text, source, confirmDuplicate } = body;
  if (typeof text !== 'string' || (source !== 'paste' && source !== 'file')) {
    return reply(ROUTE, 400);
  }

  const moment = now(request.headers.get('x-test-now'));
  const checked = await checkGoalText(text, moment);
  if (!checked.ok) return reply(ROUTE, 422, { errors: checked.errors, warnings: checked.warnings });
  if (checked.duplicateOf && confirmDuplicate !== true) {
    return reply(ROUTE, 409, { duplicateOf: checked.duplicateOf });
  }
  const id = await saveGoal(getDb(), { goal: checked.goal, rawJson: text, source, now: moment });
  return reply(ROUTE, 201, { id });
}
