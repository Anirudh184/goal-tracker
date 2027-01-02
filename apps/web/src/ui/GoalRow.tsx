import Link from 'next/link';
import { dayMonth } from '../checkin/resultLine';
import { copy } from '../copy';
import type { DashboardRow } from '../dashboard/row';
import { Dots } from './Dots';
import { StatusBadge } from './StatusBadge';

export function GoalRow({ row }: { row: DashboardRow }) {
  const time = row.timeText;
  return (
    <article className="rounded border border-muted-text/30 p-4">
      <h2 className="text-lg font-semibold">
        <Link href={`/goals/${row.id}`} className="tap-target inline-flex items-center underline">
          {row.title}
        </Link>
      </h2>
      <StatusBadge status={row.status} daysInStatus={row.daysInStatus} />
      {row.wayBack && <p className="mt-2">{copy.wayBack}</p>}
      <div className="mt-3">
        <Dots dots={row.dots} />
      </div>
      <p className="mt-3 border-t border-muted-text/30 pt-2 text-muted-text">
        {time.kind === 'day' && copy.dayOf(time.day, time.of)}
        {time.kind === 'starts' && copy.dashboard.startsOn(dayMonth(time.date))}
        {time.kind === 'finished' && copy.dashboard.finishedOn(dayMonth(time.date))}
      </p>
    </article>
  );
}
