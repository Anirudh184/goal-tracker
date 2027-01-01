import { and, eq } from 'drizzle-orm';
import type { Db } from '../client.js';
import { answers, checkIns, goals, questions, users } from '../schema.js';

export interface SeedQuestion {
  text?: string;
  goodAnswer?: 'yes' | 'no';
  isMinimum?: boolean;
  weekdays?: string[] | null;
}

export interface SeedGoal {
  title?: string;
  startDate: string;
  endDate?: string;
  trackingStart?: string;
  activeDays?: string[];
  questions?: SeedQuestion[];
}

const ALL_DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

/** Inserts a goal with its questions directly, for tests that need data without the app's own save path. */
export async function seedGoal(
  db: Db,
  input: SeedGoal,
): Promise<{ goalId: string; questionIds: string[] }> {
  const [owner] = await db.select().from(users);
  if (!owner) throw new Error('the migration should have created the owner row');
  const [goal] = await db
    .insert(goals)
    .values({
      userId: owner.id,
      title: input.title ?? 'Read six books',
      startDate: input.startDate,
      endDate: input.endDate ?? '2027-03-31',
      trackingStart: input.trackingStart ?? input.startDate,
      activeDays: input.activeDays ?? ALL_DAYS,
      sortOrder: 1,
    })
    .returning();
  if (!goal) throw new Error('goal not inserted');

  const specs = input.questions ?? [{ isMinimum: true }, {}, {}, {}];
  const rows = await db
    .insert(questions)
    .values(
      specs.map((q, i) => ({
        goalId: goal.id,
        text: q.text ?? `Question ${i + 1}`,
        goodAnswer: q.goodAnswer ?? ('yes' as const),
        isMinimum: q.isMinimum ?? false,
        weekdays: q.weekdays ?? null,
        position: i + 1,
        activeFrom: goal.trackingStart,
      })),
    )
    .returning();
  return { goalId: goal.id, questionIds: rows.sort((a, b) => a.position - b.position).map((r) => r.id) };
}

/** Records an answer for a question on a date, creating the check-in if needed. Latest tap wins. */
export async function recordAnswer(
  db: Db,
  goalId: string,
  date: string,
  questionId: string,
  value: boolean,
): Promise<void> {
  await db.insert(checkIns).values({ goalId, date }).onConflictDoNothing();
  const [checkIn] = await db
    .select()
    .from(checkIns)
    .where(and(eq(checkIns.goalId, goalId), eq(checkIns.date, date)));
  if (!checkIn) throw new Error('check-in not found');
  await db
    .insert(answers)
    .values({ checkInId: checkIn.id, questionId, value })
    .onConflictDoUpdate({
      target: [answers.checkInId, answers.questionId],
      set: { value, tappedAt: new Date() },
    });
}

/** Answers every question of a goal on a date. `goodCount` of them get the good answer, the rest the other one. */
export async function answerDay(
  db: Db,
  goalId: string,
  questionIds: readonly string[],
  date: string,
  goodCount: number,
  answeredCount: number = questionIds.length,
): Promise<void> {
  for (let i = 0; i < answeredCount; i++) {
    await recordAnswer(db, goalId, date, questionIds[i] as string, i < goodCount);
  }
}
