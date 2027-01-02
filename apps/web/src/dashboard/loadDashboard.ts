import { isOpen, todayInZone } from '@goal-tracker/core';
import {
  closeDueDays,
  getCheckInState,
  getOwner,
  listActiveGoalsWithDays,
  type Db,
} from '@goal-tracker/db';
import { buildRow, type DashboardRow } from './row';

export interface Dashboard {
  today: string;
  rows: DashboardRow[];
  /** Today is open and some goal due today still has unanswered questions (DSH-05). */
  banner: boolean;
  /** Goals due today with unanswered questions, and how many questions that is (DSH-05). */
  toAnswer: { goals: number; questions: number };
}

/** Closes due days, then reads the rows and the banner state (TEC-09). */
export async function loadDashboard(db: Db, moment: Date): Promise<Dashboard> {
  const owner = await getOwner(db);
  const today = todayInZone(moment, owner.timeZone);
  await closeDueDays(db, moment, owner);
  const rows = (await listActiveGoalsWithDays(db)).map((g) => buildRow(g, today));
  const open = isOpen(today, moment, owner.timeZone, owner.eveningTime);
  const state = open ? await getCheckInState(db, today, moment) : null;
  const waiting = state?.goals.filter((g) => g.result === null) ?? [];
  const questions = waiting.reduce(
    (total, g) => total + g.questions.filter((q) => !(q.id in g.answers)).length,
    0,
  );
  return {
    today,
    rows,
    banner: waiting.length > 0,
    toAnswer: { goals: waiting.length, questions },
  };
}
