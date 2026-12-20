import { addDays, isCalendarDate, isOpen, todayInZone } from '@goal-tracker/core';
import { closeDueDays, getCheckInState, getOwner, markOpened } from '@goal-tracker/db';
import { now } from '@goal-tracker/db/clock';
import { headers } from 'next/headers';
import { requireSession } from '../../../src/auth/guard';
import { dayMonth, resultLine } from '../../../src/checkin/resultLine';
import { dayView } from '../../../src/checkin/view';
import { copy } from '../../../src/copy';
import { getDb } from '../../../src/db';
import { GoalScreen } from './GoalScreen';

const href = (date: string, goal?: string) =>
  `/check-in?date=${date}${goal ? `&goal=${goal}` : ''}`;
const quietLink = 'tap-target inline-flex items-center text-link underline';

export default async function CheckInPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; goal?: string }>;
}) {
  await requireSession();
  const query = await searchParams;
  const moment = now((await headers()).get('x-test-now'));
  const db = getDb();
  const owner = await getOwner(db);
  const today = todayInZone(moment, owner.timeZone);
  const yesterday = addDays(today, -1);
  const open = (date: string) => isOpen(date, moment, owner.timeZone, owner.eveningTime);
  await closeDueDays(db, moment, owner);

  // A date that is no longer open, or not yet open, opens today (CHK-06).
  const asked = query.date && isCalendarDate(query.date) ? query.date : today;
  const date = open(asked) ? asked : today;
  const closed = asked < today && !open(asked);
  const state = await getCheckInState(db, date, moment);

  // The named goal, or the first one not yet answered (CHK-01).
  const goal =
    state.goals.find((g) => g.id === query.goal) ?? state.goals.find((g) => g.result === null);
  if (goal) await markOpened(db, goal.id, date, moment);
  const next = state.goals.find((g) => g.result === null && g.id !== goal?.id);

  // Yesterday is a quiet link while it is open. Older days are never offered (CHK-05).
  const offerYesterday =
    date === today &&
    open(yesterday) &&
    (await getCheckInState(db, yesterday, moment)).goals.length > 0;

  return (
    <main className="mx-auto max-w-xl p-4 break-words">
      {closed && <p role="status">{copy.checkIn.closed}</p>}
      <p className="text-muted-text">
        {date === today ? copy.checkIn.today : copy.checkIn.yesterday(dayMonth(date))}
      </p>

      {state.goals.length === 0 && <p className="mt-4">{copy.nothingToAnswer}</p>}

      {goal && (
        <GoalScreen
          key={`${date}:${goal.id}`}
          goalId={goal.id}
          title={goal.title}
          date={date}
          today={today}
          questions={goal.questions}
          initialAnswers={goal.answers}
          initialView={goal.result && dayView(goal.result)}
          nextHref={next ? href(date, next.id) : href(date)}
          nextLabel={next ? copy.checkIn.nextGoal : copy.checkIn.done}
        />
      )}

      {!goal &&
        state.goals.map((g) => {
          const view = dayView(g.result!);
          return (
            <section key={g.id} className="mt-4">
              <h2 className="text-lg font-semibold">{g.title}</h2>
              <p>{resultLine({ ...view, ...view.score, date, today })}</p>
              <a href={href(date, g.id)} className={quietLink}>
                {copy.checkIn.changeAnswers}
              </a>
            </section>
          );
        })}

      <p className="mt-6">
        {offerYesterday && (
          <a href={href(yesterday)} className={quietLink}>
            {copy.checkIn.answerYesterday}
          </a>
        )}
        {date !== today && (
          <a href="/check-in" className={quietLink}>
            {copy.checkIn.backToToday}
          </a>
        )}
      </p>
    </main>
  );
}
