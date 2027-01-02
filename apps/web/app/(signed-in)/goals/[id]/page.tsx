import { getGoal, listCurrentQuestions } from '@goal-tracker/db';
import { now } from '@goal-tracker/db/clock';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { requireSession } from '../../../../src/auth/guard';
import { dayMonth } from '../../../../src/checkin/resultLine';
import { copy } from '../../../../src/copy';
import { loadDashboard } from '../../../../src/dashboard/loadDashboard';
import { getDb } from '../../../../src/db';
import { BackLink } from '../../../../src/ui/BackLink';
import { StatusBadge } from '../../../../src/ui/StatusBadge';
import { ArchiveButton } from './ArchiveButton';

const WEEKDAY: Record<string, string> = {
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
  sun: 'Sun',
};
const heading = 'text-xs font-semibold tracking-[0.06em] text-muted-text uppercase';

/** The goal as it was written, read-only: no edit controls and no calendar (FR-013, DSH-10, DSH-11). */
export default async function GoalPage({ params }: { params: Promise<{ id: string }> }) {
  await requireSession();
  const db = getDb();
  const goal = await getGoal(db, (await params).id);
  if (!goal) notFound();
  const words = copy.goalPage;

  if (goal.state !== 'active') {
    return (
      <main className="mx-auto flex max-w-xl flex-col gap-5 p-4 break-words">
        <BackLink href="/">{words.back}</BackLink>
        <h1 className="px-1 text-[28px] leading-[34px] font-bold tracking-tight">{goal.title}</h1>
        <p className="px-1 text-[15px] text-secondary-text">{copy.goals.archived}</p>
      </main>
    );
  }

  const moment = now((await headers()).get('x-test-now'));
  const [{ rows }, questions] = await Promise.all([
    loadDashboard(db, moment),
    listCurrentQuestions(db, goal.id),
  ]);
  const row = rows.find((r) => r.id === goal.id);
  const time = row?.timeText;
  const parts: [string, string][] = [
    [words.why, goal.why],
    [words.identity, goal.identity],
    [words.obstacle, goal.obstaclePlan],
  ];
  const written = parts.filter(([, text]) => text.trim() !== '');

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-5 p-4 break-words">
      <BackLink href="/">{words.back}</BackLink>

      <div className="flex flex-col gap-3 px-1">
        <h1 className="text-[28px] leading-[34px] font-bold tracking-tight">{goal.title}</h1>
        {row && <StatusBadge status={row.status} daysInStatus={row.daysInStatus} />}
      </div>

      {time?.kind === 'day' && (
        <div className="flex flex-col gap-2 px-1">
          <div className="flex justify-between text-[13px] text-muted-text">
            <span>{copy.dayOf(time.day, time.of)}</span>
            <span>{words.endsOn(dayMonth(goal.endDate))}</span>
          </div>
          <div
            role="progressbar"
            aria-label={copy.dayOf(time.day, time.of)}
            aria-valuemin={0}
            aria-valuemax={time.of}
            aria-valuenow={time.day}
            className="h-1 overflow-hidden rounded-sm bg-card-border"
          >
            <div
              className="h-full bg-control"
              style={{ width: `${Math.min(100, Math.round((time.day / time.of) * 100))}%` }}
            />
          </div>
        </div>
      )}
      {time?.kind === 'starts' && (
        <p className="px-1 text-[13px] text-muted-text">{copy.dashboard.startsOn(dayMonth(time.date))}</p>
      )}

      {written.length > 0 && (
        <section className="flex flex-col gap-3.5 rounded-2xl border border-card-border bg-card p-4">
          {written.map(([name, text]) => (
            <div key={name} className="flex flex-col gap-1">
              <h2 className={heading}>{name}</h2>
              <p className="text-[15px] leading-[22px] whitespace-pre-wrap">{text}</p>
            </div>
          ))}
        </section>
      )}

      <section className="flex flex-col gap-2.5">
        <h2 className="text-[17px] font-semibold">{words.nightly}</h2>
        <ol
          aria-label={words.nightly}
          className="overflow-hidden rounded-2xl border border-card-border bg-card"
        >
          {questions.map((q, i) => (
            <li
              key={i}
              className="flex flex-col items-start gap-1 border-b border-card-border px-4 py-3.5 last:border-b-0"
            >
              <span className="text-[15px] leading-[21px] whitespace-pre-wrap">{q.text}</span>
              {q.isMinimum && (
                <span className="rounded-full border border-control px-2 py-0.5 text-xs font-semibold text-chip-text">
                  {words.minimum}
                </span>
              )}
              {q.goodAnswer === 'no' && (
                <span className="text-xs text-muted-text">{words.goodAnswer(q.goodAnswer)}</span>
              )}
              {q.weekdays && (
                <span className="text-xs text-muted-text">
                  {q.weekdays.map((d) => WEEKDAY[d] ?? d).join(', ')}
                </span>
              )}
            </li>
          ))}
        </ol>
      </section>

      <ArchiveButton id={goal.id} title={goal.title} />
    </main>
  );
}
