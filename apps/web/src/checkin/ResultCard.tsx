import type { ReactNode } from 'react';
import { resultParts, type ResultInput, type Status } from './resultLine';

const TONE: Record<Status, string> = {
  on_track: 'text-on-track-text',
  slipping: 'text-slipping-text',
  off_track: 'text-off-track-text',
};

/**
 * The line after a goal's day is answered (CHK-09): the score, where the goal stands, and the
 * small step for tomorrow after a day that was not good. The dot is decoration: the words carry it.
 */
export function ResultBody({ input }: { input: ResultInput }) {
  const { change, step } = resultParts(input);
  return (
    <>
      <p className={`flex items-center gap-2 text-sm leading-5 font-semibold ${TONE[input.status]}`}>
        <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-current" />
        {change}
      </p>{' '}
      {step && <p className="text-sm leading-5 text-secondary-text">{step}</p>}
    </>
  );
}

/** The score as "3 of 4 today." */
export function Score({ input, className = '' }: { input: ResultInput; className?: string }) {
  return <span className={className}>{resultParts(input).score}</span>;
}

/** The card shown under the questions once the day is answered. Announced politely. */
export function ResultCard({ input, children }: { input: ResultInput; children?: ReactNode }) {
  return (
    <div
      role="status"
      className="flex flex-col gap-2.5 rounded-2xl border border-card-border bg-card p-4"
    >
      <p className="text-[15px] font-semibold text-page-text tabular-nums">
        <Score input={input} />
      </p>{' '}
      <ResultBody input={input} />
      {children}
    </div>
  );
}
