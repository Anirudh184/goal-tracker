import Link from 'next/link';
import { dayMonth } from '../checkin/resultLine';
import { copy } from '../copy';
import type { DashboardRow } from '../dashboard/row';
import { Dots } from './Dots';
import { StatusBadge } from './StatusBadge';

/** One goal as a card. The title is the link, and it stretches over the whole card. */
export function GoalRow({ row }: { row: DashboardRow }) {
  const time = row.timeText;
  return (
    <article className="relative flex flex-col gap-3 rounded-2xl border border-card-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-[17px] leading-[22px] font-semibold text-card-text">
          <Link href={`/goals/${row.id}`} className="after:absolute after:inset-0 after:rounded-2xl">
            {row.title}
          </Link>
        </h2>
        <span className="shrink-0 pt-[3px] text-xs text-muted-text">
          {time.kind === 'day' && copy.dayOf(time.day, time.of)}
          {time.kind === 'starts' && copy.dashboard.startsOn(dayMonth(time.date))}
          {time.kind === 'finished' && copy.dashboard.finishedOn(dayMonth(time.date))}
        </span>
      </div>
      <StatusBadge status={row.status} daysInStatus={row.daysInStatus} />
      <Dots dots={row.dots} />
      {row.wayBack && <p className="text-[13px] leading-[18px] text-secondary-text">{copy.wayBack}</p>}
    </article>
  );
}
