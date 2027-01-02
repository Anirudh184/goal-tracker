import { now } from '@goal-tracker/db/clock';
import { headers } from 'next/headers';
import Link from 'next/link';
import { requireSession } from '../../src/auth/guard';
import { copy } from '../../src/copy';
import { loadDashboard } from '../../src/dashboard/loadDashboard';
import { getDb } from '../../src/db';
import { GoalRow } from '../../src/ui/GoalRow';
import { Logo } from '../../src/ui/Logo';

const quietLink = 'tap-target inline-flex items-center text-link underline';

export default async function DashboardPage() {
  await requireSession();
  const moment = now((await headers()).get('x-test-now'));
  const { rows, banner } = await loadDashboard(getDb(), moment);

  return (
    <main className="mx-auto max-w-xl p-4 break-words">
      <div className="mb-4">
        <Logo />
      </div>
      {banner && (
        <a
          href="/check-in"
          className="tap-target mb-4 flex items-center rounded bg-yes-bg px-4 py-3 font-semibold text-on-button"
        >
          {copy.dashboard.banner}
        </a>
      )}

      {rows.length === 0 ? (
        <section>
          <h1 className="text-xl font-semibold">{copy.dashboard.emptyTitle}</h1>
          <p className="mt-2">{copy.dashboard.emptyHow}</p>
          <Link href="/goals/new" className={`${quietLink} mt-2`}>
            {copy.dashboard.addFirst}
          </Link>
        </section>
      ) : (
        <div className="flex flex-col gap-4">
          {rows.map((row) => (
            <GoalRow key={row.id} row={row} />
          ))}
        </div>
      )}

      <p className="mt-6 flex gap-4">
        <Link href="/goals/new" className={quietLink}>
          {copy.dashboard.addGoal}
        </Link>
        <a href="/settings" className={quietLink}>
          {copy.dashboard.settings}
        </a>
      </p>
    </main>
  );
}
