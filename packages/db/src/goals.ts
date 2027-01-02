/** Goals: saving, listing and archiving (GOAL-01, GOAL-06, GOAL-07, GOAL-08). */
import { trackingStart } from '@goal-tracker/core';
import type { NormalisedGoal } from '@goal-tracker/goal-format';
import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import type { Db } from './client.js';
import { rebuildLocked, type Tx } from './closing.js';
import { actions, goalImports, goals, questions, users } from './schema.js';

export type Goal = typeof goals.$inferSelect;

export interface SaveGoalInput {
  goal: NormalisedGoal;
  /** The text as received. */
  rawJson: string;
  source: 'paste' | 'file';
  now: Date;
}

/** Saves a checked goal with its questions, actions and raw text, and its first day. */
export async function saveGoal(db: Db, input: SaveGoalInput): Promise<string> {
  const { goal, now } = input;
  return db.transaction(async (tx) => {
    const [owner] = await tx.select().from(users);
    if (!owner) throw new Error('the owner row is missing: run pnpm db:migrate');
    const firstDay = trackingStart(goal.startDate, now, owner.timeZone, owner.eveningTime);
    const [last] = await tx
      .select({ order: sql<number>`coalesce(max(${goals.sortOrder}), 0)::int` })
      .from(goals);

    const [row] = await tx
      .insert(goals)
      .values({
        userId: owner.id,
        title: goal.title,
        why: goal.why,
        identity: goal.identity,
        obstaclePlan: goal.obstaclePlan,
        startDate: goal.startDate,
        endDate: goal.endDate,
        trackingStart: firstDay,
        activeDays: goal.activeDays,
        targetUnit: goal.target?.unit,
        targetStart: goal.target?.start.toString(),
        targetGoal: goal.target?.goal.toString(),
        sortOrder: (last?.order ?? 0) + 1,
        createdAt: now,
      })
      .returning({ id: goals.id });
    if (!row) throw new Error('goal not inserted');

    await tx.insert(questions).values(
      goal.questions.map((q, i) => ({
        goalId: row.id,
        text: q.text,
        goodAnswer: q.goodAnswer,
        isMinimum: q.isMinimum,
        weekdays: q.weekdays,
        position: i + 1,
        activeFrom: firstDay,
      })),
    );
    if (goal.actions.length > 0) {
      await tx.insert(actions).values(
        goal.actions.map((a, i) => ({ goalId: row.id, ...a, position: i + 1 })),
      );
    }
    await tx.insert(goalImports).values({ goalId: row.id, source: input.source, rawJson: input.rawJson });
    await rebuildLocked(tx, row.id, now, owner);
    return row.id;
  });
}

const comparable = (title: string) => title.trim().toLowerCase();

/** The id of an active goal with the same title, ignoring case and outer spaces (GOAL-06). */
export async function findDuplicateTitle(db: Db, title: string): Promise<string | null> {
  const match = (await listActiveGoals(db)).find((g) => comparable(g.title) === comparable(title));
  return match?.id ?? null;
}

export async function countActiveGoals(db: Db): Promise<number> {
  return (await listActiveGoals(db)).length;
}

/** Active goals in the order they were added (DSH-01). */
export async function listActiveGoals(db: Db): Promise<Goal[]> {
  return db.select().from(goals).where(eq(goals.state, 'active')).orderBy(asc(goals.sortOrder));
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getGoal(db: Db | Tx, id: string): Promise<Goal | null> {
  if (!UUID.test(id)) return null;
  const [goal] = await db.select().from(goals).where(eq(goals.id, id));
  return goal ?? null;
}

/** One way only. History is kept (GOAL-08). */
export async function archiveGoal(
  db: Db,
  id: string,
): Promise<'archived' | 'already_archived' | 'not_found'> {
  if (!UUID.test(id)) return 'not_found';
  const changed = await db
    .update(goals)
    .set({ state: 'archived' })
    .where(and(eq(goals.id, id), eq(goals.state, 'active')))
    .returning({ id: goals.id });
  if (changed.length > 0) return 'archived';
  return (await getGoal(db, id)) ? 'already_archived' : 'not_found';
}

export interface CurrentQuestion {
  text: string;
  goodAnswer: 'yes' | 'no';
  isMinimum: boolean;
  /** Null means every active day. */
  weekdays: string[] | null;
}

/** The questions a goal asks now, in order. A closed question has an end date (FR-013). */
export async function listCurrentQuestions(db: Db, goalId: string): Promise<CurrentQuestion[]> {
  if (!UUID.test(goalId)) return [];
  const rows = await db
    .select({
      text: questions.text,
      goodAnswer: questions.goodAnswer,
      isMinimum: questions.isMinimum,
      weekdays: questions.weekdays,
    })
    .from(questions)
    .where(and(eq(questions.goalId, goalId), isNull(questions.activeTo)))
    .orderBy(asc(questions.position));
  return rows;
}
