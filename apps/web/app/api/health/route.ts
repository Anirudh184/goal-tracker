import { getOwner } from '@goal-tracker/db';
import { getDb } from '../../../src/db';

export const dynamic = 'force-dynamic';

/** No session needed. Says only whether the database answers (QLT-03). */
export async function GET() {
  try {
    await getOwner(getDb());
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}
