import { now } from '@goal-tracker/db/clock';
import { headers } from 'next/headers';
import Link from 'next/link';
import { requireSession } from '../../src/auth/guard';
import { copy } from '../../src/copy';
import { loadDashboard } from '../../src/dashboard/loadDashboard';
import { getDb } from '../../src/db';
import { dateHeading } from '../../src/format';
import { AnswerBanner } from '../../src/ui/AnswerBanner';
import { buttonClass } from '../../src/ui/Button';
import { GoalRow } from '../../src/ui/GoalRow';
import { Logo } from '../../src/ui/Logo';
import { PageHeader } from '../../src/ui/PageHeader';

const PLUS = (
  <svg
    aria-hidden="true"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
  >
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export default async function DashboardPage() {
  await requireSession();
  const moment = now((await headers()).get('x-test-now'));
  const { today, rows, banner, toAnswer } = await loadDashboard(getDb(), moment);

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4 break-words">
      <header className="flex items-center justify-between px-1 pt-1">
        <Logo />
        <Link
          href="/settings"
          aria-label={copy.home.settingsLabel}
          className="tap-target flex items-center justify-center rounded-xl text-muted-text"
        >
          <svg
            aria-hidden="true"
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5h0a1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
          </svg>
        </Link>
      </header>

      <PageHeader eyebrow={dateHeading(today)} title={copy.home.title} />

      {banner && <AnswerBanner goals={toAnswer.goals} questions={toAnswer.questions} />}

      {rows.length === 0 ? (
        <section className="flex flex-col gap-3 rounded-2xl border border-card-border bg-card p-4">
          <h2 className="text-[17px] font-semibold text-card-text">{copy.dashboard.emptyTitle}</h2>
          <p className="text-[15px] text-secondary-text">{copy.dashboard.emptyHow}</p>
          <Link href="/goals/new" className={buttonClass('primary')}>
            {copy.dashboard.addFirst}
          </Link>
        </section>
      ) : (
        rows.map((row) => <GoalRow key={row.id} row={row} />)
      )}

      <div className="flex px-1 pt-1">
        <Link
          href="/goals/new"
          className="tap-target flex items-center gap-1.5 text-sm font-medium text-link"
        >
          {PLUS}
          {copy.dashboard.addGoal}
        </Link>
      </div>
    </main>
  );
}
