import Link from 'next/link';
import { ResultBody, Score } from '../../../src/checkin/ResultCard';
import type { ResultInput } from '../../../src/checkin/resultLine';
import { copy } from '../../../src/copy';
import { ButtonLink } from '../../../src/ui/Button';
import type { ReactNode } from 'react';

export interface SummaryGoal {
  id: string;
  title: string;
  input: ResultInput;
  changeHref: string;
}

/** The screen after the last goal: every goal's result, and a way back to change an answer (CHK-09, CHK-10). */
export function CheckInSummary({
  goals,
  heading,
  note,
  footer,
}: {
  goals: SummaryGoal[];
  heading: string;
  note: string;
  footer?: ReactNode;
}) {
  return (
    <div className="flex min-h-[calc(100dvh-2rem)] flex-col gap-6 pt-10">
      <div className="flex flex-col items-start gap-3.5 px-1">
        <span
          aria-hidden="true"
          className="flex size-12 items-center justify-center rounded-full bg-on-track-bg text-on-track-text"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7" />
          </svg>
        </span>
        <h1 className="text-[28px] leading-[34px] font-bold tracking-tight">{heading}</h1>
        <p className="text-[15px] leading-[22px] text-secondary-text">{note}</p>
      </div>

      <ul className="flex flex-col gap-3">
        {goals.map((goal) => (
          <li
            key={goal.id}
            className="flex flex-col gap-2.5 rounded-2xl border border-card-border bg-card p-4"
          >
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-base leading-[22px] font-semibold text-card-text">{goal.title}</h2>
              <Score input={goal.input} className="shrink-0 text-[15px] font-semibold tabular-nums" />
            </div>{' '}
            <ResultBody input={goal.input} />
            <Link
              href={goal.changeHref}
              className="tap-target inline-flex items-center self-start text-sm text-link underline"
            >
              {copy.checkIn.changeAnswers}
              <span className="sr-only"> for {goal.title}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-col gap-2">
        <ButtonLink href="/">{copy.checkIn.done}</ButtonLink>
        {footer}
      </div>
    </div>
  );
}
