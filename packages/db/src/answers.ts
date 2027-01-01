/**
 * Check-ins and answers (CHK-01 to CHK-09, STA-04). `saveAnswer` is the only code that
 * creates an answer, and only the owner's tap calls it (Constitution II).
 */
import {
  dueQuestions,
  isOpen,
  scheduledDays,
  type QuestionRow,
  type Status,
  type Weekday,
} from '@goal-tracker/core';
import { and, desc, eq, lt, sql } from 'drizzle-orm';
import type { Db } from './client.js';
import { lockGoal, rebuildLocked, type Tx } from './closing.js';
import { getGoal, listActiveGoals, type Goal } from './goals.js';
import { answers, checkIns, goalDays, questions, users } from './schema.js';

/** A goal's score for one date, with what the result line needs (CHK-09). */
export interface DayScore {
  good: number;
  due: number;
  status: Status;
  /** The status before this date. */
  previousStatus: Status;
  /** Every due question has an answer. */
  dayIsAnswered: boolean;
  minimumQuestion: string;
}

export interface CheckInGoal {
  id: string;
  title: string;
  questions: { id: string; text: string }[];
  answers: Record<string, boolean>;
  /** Null until the day is an answered day. */
  result: DayScore | null;
}

export interface CheckInState {
  date: string;
  open: boolean;
  goals: CheckInGoal[];
}

type Question = typeof questions.$inferSelect;

async function dueOn(db: Db | Tx, goal: Goal, date: string): Promise<Question[]> {
  const days = scheduledDays(date, date, goal.activeDays as Weekday[]);
  if (date < goal.trackingStart || date > goal.endDate || days.length === 0) return [];
  const rows = await db.select().from(questions).where(eq(questions.goalId, goal.id));
  const source = rows.map((q) => ({ ...q, weekdays: q.weekdays as QuestionRow['weekdays'] }));
  const due = new Set(dueQuestions(source, date).map((q) => q.id));
  return rows.filter((q) => due.has(q.id)).sort((a, b) => a.position - b.position);
}

async function answersFor(db: Db | Tx, goalId: string, date: string) {
  const rows = await db
    .select({ questionId: answers.questionId, value: answers.value })
    .from(answers)
    .innerJoin(checkIns, eq(answers.checkInId, checkIns.id))
    .where(and(eq(checkIns.goalId, goalId), eq(checkIns.date, date)));
  return Object.fromEntries(rows.map((r) => [r.questionId, r.value]));
}

async function scoreFor(
  db: Db | Tx,
  goalId: string,
  date: string,
  due: readonly Question[],
  given: Record<string, boolean>,
): Promise<DayScore> {
  const [day] = await db
    .select()
    .from(goalDays)
    .where(and(eq(goalDays.goalId, goalId), eq(goalDays.date, date)));
  const [before] = await db
    .select({ status: goalDays.status })
    .from(goalDays)
    .where(and(eq(goalDays.goalId, goalId), lt(goalDays.date, date)))
    .orderBy(desc(goalDays.date))
    .limit(1);
  const previousStatus = before?.status ?? 'on_track';
  return {
    // Counted here because an open, unfinished day has no score in goal_days.
    good: due.filter((q) => given[q.id] === (q.goodAnswer === 'yes')).length,
    due: due.length,
    status: day?.status ?? previousStatus,
    previousStatus,
    dayIsAnswered: due.every((q) => q.id in given),
    minimumQuestion: due.find((q) => q.isMinimum)?.text ?? '',
  };
}

/** The goals due on a date, with their questions, saved answers and results. */
export async function getCheckInState(db: Db, date: string, now: Date): Promise<CheckInState> {
  const [owner] = await db.select().from(users);
  if (!owner) throw new Error('the owner row is missing: run pnpm db:migrate');
  const goals: CheckInGoal[] = [];
  for (const goal of await listActiveGoals(db)) {
    const due = await dueOn(db, goal, date);
    if (due.length === 0) continue;
    const given = await answersFor(db, goal.id, date);
    const score = await scoreFor(db, goal.id, date, due, given);
    goals.push({
      id: goal.id,
      title: goal.title,
      questions: due.map((q) => ({ id: q.id, text: q.text })),
      answers: given,
      result: score.dayIsAnswered ? score : null,
    });
  }
  return { date, open: isOpen(date, now, owner.timeZone, owner.eveningTime), goals };
}

/** Records that a goal's screen was shown for an open date. Safe to call again. */
export async function markOpened(db: Db | Tx, goalId: string, date: string, now: Date): Promise<void> {
  await db
    .insert(checkIns)
    .values({ goalId, date, openedAt: now })
    .onConflictDoUpdate({
      target: [checkIns.goalId, checkIns.date],
      set: { openedAt: sql`coalesce(${checkIns.openedAt}, excluded.opened_at)` },
    });
}

export type SaveResult =
  | { kind: 'saved'; day: DayScore }
  | { kind: 'closed' }
  | { kind: 'not_found' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Saves one tap and recalculates the goal in the same transaction. The latest tap wins
 * (CHK-03, CHK-07, STA-04). A closed or future date is refused (CHK-04).
 */
export async function saveAnswer(
  db: Db,
  goalId: string,
  date: string,
  questionId: string,
  value: boolean,
  now: Date,
): Promise<SaveResult> {
  if (!UUID.test(goalId) || !UUID.test(questionId)) return { kind: 'not_found' };
  return db.transaction(async (tx): Promise<SaveResult> => {
    await lockGoal(tx, goalId);
    const goal = await getGoal(tx, goalId);
    if (!goal || goal.state !== 'active') return { kind: 'not_found' };
    const due = await dueOn(tx, goal, date);
    if (!due.some((q) => q.id === questionId)) return { kind: 'not_found' };
    const [owner] = await tx.select().from(users);
    if (!owner) throw new Error('the owner row is missing: run pnpm db:migrate');
    if (!isOpen(date, now, owner.timeZone, owner.eveningTime)) return { kind: 'closed' };

    await markOpened(tx, goalId, date, now);
    const [checkIn] = await tx
      .select()
      .from(checkIns)
      .where(and(eq(checkIns.goalId, goalId), eq(checkIns.date, date)));
    if (!checkIn) throw new Error('check-in not found');
    await tx
      .insert(answers)
      .values({ checkInId: checkIn.id, questionId, value, tappedAt: now })
      .onConflictDoUpdate({
        target: [answers.checkInId, answers.questionId],
        set: { value, tappedAt: now },
      });

    const given = await answersFor(tx, goalId, date);
    if (!checkIn.answeredAt && due.every((q) => q.id in given)) {
      await tx.update(checkIns).set({ answeredAt: now }).where(eq(checkIns.id, checkIn.id));
    }
    await rebuildLocked(tx, goalId, now, owner);
    return { kind: 'saved', day: await scoreFor(tx, goalId, date, due, given) };
  });
}
