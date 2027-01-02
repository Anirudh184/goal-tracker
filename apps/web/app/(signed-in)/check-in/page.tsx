import { addDays, isCalendarDate, isOpen, todayInZone } from '@goal-tracker/core';
import { closeDueDays, getCheckInState, getOwner, markOpened } from '@goal-tracker/db';
import { now } from '@goal-tracker/db/clock';
import { headers } from 'next/headers';
import Link from 'next/link';
import { requireSession } from '../../../src/auth/guard';
import { dayMonth } from '../../../src/checkin/resultLine';
import { dayView } from '../../../src/checkin/view';
import { copy } from '../../../src/copy';
import { getDb } from '../../../src/db';
import { timeText } from '../../../src/format';
import { CheckInSummary } from './CheckInSummary';
import { GoalScreen } from './GoalScreen';

const href = (date: string, goal?: string) =>
  `/check-in?date=${date}${goal ? `&goal=${goal}` : ''}`;
const quietLink = 'tap-target flex items-center justify-center text-sm text-muted-text';

function weekday(date: string): string {
  return new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' }).format(
    new Date(`${date}T00:00:00Z`),
  );
}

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

  const words = copy.checkInScreen;
  const when = date === today ? words.today(weekday(date)) : words.yesterday(dayMonth(date));
  const footer = (
    <>
      {offerYesterday && (
        <Link href={href(yesterday)} className={quietLink}>
          {words.answerYesterday}
        </Link>
      )}
      {date !== today && (
        <Link href="/check-in" className={quietLink}>
          {words.backToToday}
        </Link>
      )}
    </>
  );

  return (
    <main className="mx-auto max-w-xl p-4 break-words">
      {closed && (
        <p role="status" className="mb-3 rounded-xl border border-warning-border bg-warning-bg px-3.5 py-3 text-[13px] leading-[19px]">
          {copy.checkIn.closed}
        </p>
      )}

      {state.goals.length === 0 && (
        <div className="flex flex-col gap-2 pt-10">
          <p className="text-[13px] font-medium text-muted-text">{when}</p>
          <h1 className="text-[26px] leading-8 font-bold tracking-tight">{copy.nothingToAnswer}</h1>
          <div className="mt-4">{footer}</div>
        </div>
      )}

      {goal && (
        <GoalScreen
          key={`${date}:${goal.id}`}
          goalId={goal.id}
          title={goal.title}
          date={date}
          today={today}
          when={when}
          position={state.goals.findIndex((g) => g.id === goal.id) + 1}
          total={state.goals.length}
          questions={goal.questions}
          initialAnswers={goal.answers}
          initialView={goal.result && dayView(goal.result)}
          nextHref={next ? href(date, next.id) : href(date)}
          nextLabel={next ? words.nextGoal : words.done}
          footer={footer}
        />
      )}

      {!goal && state.goals.length > 0 && (
        <CheckInSummary
          heading={date === today ? words.answeredToday : words.answeredYesterday}
          note={(date === today ? words.changeUntilTomorrow : words.changeUntilToday)(
            timeText(owner.eveningTime, { short: true }),
          )}
          goals={state.goals.map((g) => {
            const view = dayView(g.result!);
            return {
              id: g.id,
              title: g.title,
              input: { ...view, ...view.score, date, today },
              changeHref: href(date, g.id),
            };
          })}
          footer={date !== today ? footer : undefined}
        />
      )}
    </main>
  );
}
