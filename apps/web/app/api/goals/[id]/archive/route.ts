import { archiveGoal } from '@goal-tracker/db';
import type { NextRequest } from 'next/server';
import { hasSession } from '../../../../../src/auth/guard';
import { getDb } from '../../../../../src/db';
import { reply } from '../../../../../src/reply';

const ROUTE = '/api/goals/[id]/archive';
const STATUS = { archived: 204, already_archived: 409, not_found: 404 } as const;

/** Archives a goal once it is confirmed. There is no request that undoes it (GOAL-08). */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await hasSession(request))) return reply(ROUTE, 401);
  const body = (await request.json().catch(() => null)) as { confirm?: unknown } | null;
  if (body?.confirm !== true) return reply(ROUTE, 400);
  return reply(ROUTE, STATUS[await archiveGoal(getDb(), (await params).id)]);
}
