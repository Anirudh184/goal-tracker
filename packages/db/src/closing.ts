/**
 * Closing days and rebuilding scores (TEC-09, STA-04, CHK-07, CHK-08, Constitution IV).
 *
 * `goal_days` is derived data. `rebuildGoal` recomputes every row for a goal from its
 * answers and questions, and the status for a day depends only on the days before it,
 * so a full rebuild gives the same rows as recomputing "from that date forward".
 * Both functions are safe to run twice.
 */
import {
  closesAt,
  computeStatus,
  dueQuestions,
  isOpen,
  scheduledDays,
  todayInZone,
  type DayInput,
  type QuestionRow,
  type Weekday,
} from '@goal-tracker/core';
import { and, eq, isNull, sql } from 'drizzle-orm';
import type { Db } from './client.js';
import { answers, checkIns, goalDays, goals, questions } from './schema.js';

/** The owner settings the day rules need. */
export interface OwnerClock {
  timeZone: string;
  /** `HH:mm` or `HH:mm:ss`. */
  eveningTime: string;
}

export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

/** Recomputes every `goal_days` row for one goal from its answers. */
export async function rebuildGoal(
  db: Db,
  goalId: string,
  now: Date,
  owner: OwnerClock,
): Promise<void> {
  await db.transaction(async (tx) => {
    await lockGoal(tx, goalId);
    await rebuildLocked(tx, goalId, now, owner);
  });
}

/**
 * Closes every active goal's days whose evening time has passed and rewrites
 * their scores. Called by the worker each minute and by data reads (TEC-09).
 */
export async function closeDueDays(db: Db, now: Date, owner: OwnerClock): Promise<void> {
  const active = await db.select({ id: goals.id }).from(goals).where(eq(goals.state, 'active'));
  for (const { id } of active) {
    await db.transaction(async (tx) => {
      await lockGoal(tx, id);
      await rebuildLocked(tx, id, now, owner);
      await closeCheckIns(tx, id, now, owner);
    });
  }
}

export async function lockGoal(tx: Tx, goalId: string): Promise<void> {
  await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${goalId}))`);
}

/** For callers that already hold a transaction, such as saving a new goal. */
export async function rebuildLocked(
  tx: Tx,
  goalId: string,
  now: Date,
  owner: OwnerClock,
): Promise<void> {
  const [goal] = await tx.select().from(goals).where(eq(goals.id, goalId));
  if (!goal) return;

  const questionRows = await tx.select().from(questions).where(eq(questions.goalId, goalId));
  const goodByQuestion = new Map(questionRows.map((q) => [q.id, q.goodAnswer === 'yes']));
  const dueSource: QuestionRow[] = questionRows.map((q) => ({
    id: q.id,
    position: q.position,
    isMinimum: q.isMinimum,
    weekdays: q.weekdays as Weekday[] | null,
    activeFrom: q.activeFrom,
    activeTo: q.activeTo,
  }));

  const answerRows = await tx
    .select({ date: checkIns.date, questionId: answers.questionId, value: answers.value })
    .from(answers)
    .innerJoin(checkIns, eq(answers.checkInId, checkIns.id))
    .where(eq(checkIns.goalId, goalId));
  const answersByDate = new Map<string, Map<string, boolean>>();
  for (const row of answerRows) {
    const day = answersByDate.get(row.date) ?? new Map<string, boolean>();
    day.set(row.questionId, row.value);
    answersByDate.set(row.date, day);
  }

  const today = todayInZone(now, owner.timeZone);
  const lastDay = goal.endDate < today ? goal.endDate : today;
  const inputs: DayInput[] = [];
  for (const date of scheduledDays(goal.trackingStart, lastDay, goal.activeDays as Weekday[])) {
    const due = dueQuestions(dueSource, date);
    if (due.length === 0) continue; // no question is due, so there is nothing to answer
    const given = answersByDate.get(date);
    let answered = 0;
    let good = 0;
    for (const question of due) {
      const value = given?.get(question.id);
      if (value === undefined) continue;
      answered += 1;
      if (value === goodByQuestion.get(question.id)) good += 1;
    }
    inputs.push({
      date,
      open: isOpen(date, now, owner.timeZone, owner.eveningTime),
      due: due.length,
      answered,
      good,
    });
  }

  const results = computeStatus(inputs);
  await tx.delete(goalDays).where(eq(goalDays.goalId, goalId));
  if (results.length > 0) {
    await tx.insert(goalDays).values(
      results.map((r) => ({
        goalId,
        date: r.date,
        outcome: r.outcome,
        goodCount: r.good,
        dueCount: r.due,
        leftOut: r.leftOut,
        status: r.status,
        daysInStatus: r.daysInStatus,
      })),
    );
  }
}

/** Sets `closed_at` on check-ins whose day has closed, to the exact closing instant. */
async function closeCheckIns(tx: Tx, goalId: string, now: Date, owner: OwnerClock): Promise<void> {
  const open = await tx
    .select({ id: checkIns.id, date: checkIns.date })
    .from(checkIns)
    .where(and(eq(checkIns.goalId, goalId), isNull(checkIns.closedAt)));
  for (const checkIn of open) {
    const closing = closesAt(checkIn.date, owner.timeZone, owner.eveningTime);
    if (closing.getTime() <= now.getTime()) {
      await tx.update(checkIns).set({ closedAt: closing }).where(eq(checkIns.id, checkIn.id));
    }
  }
}
