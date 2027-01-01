/** Active goals with their scored days, for the dashboard (TEC-02, DSH-01, DSH-03). */
import { asc, inArray } from 'drizzle-orm';
import type { Db } from './client.js';
import { listActiveGoals, type Goal } from './goals.js';
import { goalDays } from './schema.js';

export type GoalDayRow = typeof goalDays.$inferSelect;

export interface GoalWithDays {
  goal: Goal;
  /** Oldest first. */
  days: GoalDayRow[];
}

/** Active goals in the order they were added, each with every stored day. */
export async function listActiveGoalsWithDays(db: Db): Promise<GoalWithDays[]> {
  const goals = await listActiveGoals(db);
  if (goals.length === 0) return [];
  const rows = await db
    .select()
    .from(goalDays)
    .where(inArray(goalDays.goalId, goals.map((g) => g.id)))
    .orderBy(asc(goalDays.date));
  return goals.map((goal) => ({ goal, days: rows.filter((r) => r.goalId === goal.id) }));
}
