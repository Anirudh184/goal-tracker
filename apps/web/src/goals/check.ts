import { todayInZone } from '@goal-tracker/core';
import { countActiveGoals, findDuplicateTitle, getOwner } from '@goal-tracker/db';
import { extractGoalJson, parseGoal, type ParseResult } from '@goal-tracker/goal-format';
import { getDb } from '../db';

/** The one set of checks used by both the preview and the save (GOAL-02 to GOAL-07). */
export async function checkGoalText(
  text: string,
  now: Date,
): Promise<ParseResult & { duplicateOf: string | null; activeGoalCount: number }> {
  const db = getDb();
  const extracted = extractGoalJson(text);
  const { timeZone } = await getOwner(db);
  const result: ParseResult = extracted.ok
    ? parseGoal(extracted.json, { today: todayInZone(now, timeZone) })
    : { ok: false, errors: [extracted.error], warnings: [] };
  return {
    ...result,
    duplicateOf: result.ok ? await findDuplicateTitle(db, result.goal.title) : null,
    activeGoalCount: await countActiveGoals(db),
  };
}
