import { todayInZone, trackingStart } from '@goal-tracker/core';
import { countActiveGoals, findDuplicateTitle, getOwner } from '@goal-tracker/db';
import { extractGoalJson, parseGoal, type ParseResult } from '@goal-tracker/goal-format';
import { getDb } from '../db';

/** The one set of checks used by both the preview and the save (GOAL-02 to GOAL-07). */
export async function checkGoalText(
  text: string,
  now: Date,
): Promise<
  ParseResult & {
    duplicateOf: string | null;
    activeGoalCount: number;
    /** The owner's calendar date now, and the first day that will be scored (FR-011). Null on errors. */
    today: string;
    firstDay: string | null;
  }
> {
  const db = getDb();
  const extracted = extractGoalJson(text);
  const { timeZone, eveningTime } = await getOwner(db);
  const today = todayInZone(now, timeZone);
  const result: ParseResult = extracted.ok
    ? parseGoal(extracted.json, { today })
    : { ok: false, errors: [extracted.error], warnings: [] };
  return {
    ...result,
    today,
    firstDay: result.ok ? trackingStart(result.goal.startDate, now, timeZone, eveningTime) : null,
    duplicateOf: result.ok ? await findDuplicateTitle(db, result.goal.title) : null,
    activeGoalCount: await countActiveGoals(db),
  };
}
