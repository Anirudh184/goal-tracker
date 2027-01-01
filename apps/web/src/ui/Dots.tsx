import type { Dot, DotKind } from '@goal-tracker/core';
import type { ReactNode } from 'react';
import { dayMonth } from '../checkin/resultLine';
import { copy } from '../copy';

// Five shapes that differ without colour: filled circle, diamond, cross, ring, dash (DSH-03, QLT-05).
const SHAPES: Record<DotKind, { colour: string; shape: ReactNode }> = {
  good: { colour: 'text-on-track-text', shape: <circle cx="8" cy="8" r="6" fill="currentColor" /> },
  not_good: { colour: 'text-off-track-text', shape: <path d="M8 1 15 8 8 15 1 8Z" fill="currentColor" /> },
  not_answered: {
    colour: 'text-muted-text',
    shape: <path d="M3 3 13 13M13 3 3 13" stroke="currentColor" strokeWidth="2.5" fill="none" />,
  },
  still_open: {
    colour: 'text-link',
    shape: <circle cx="8" cy="8" r="5" stroke="currentColor" strokeWidth="2" fill="none" />,
  },
  not_scheduled: {
    colour: 'text-muted-text',
    shape: <path d="M4 8h8" stroke="currentColor" strokeWidth="2" fill="none" />,
  },
};

export function Dots({ dots }: { dots: readonly Dot[] }) {
  return (
    <ol aria-label={copy.lastDays} className="flex flex-wrap gap-1">
      {dots.map((dot) => (
        <li key={dot.date} className={SHAPES[dot.kind].colour}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
            {SHAPES[dot.kind].shape}
          </svg>
          <span className="sr-only">{`${dayMonth(dot.date)}: ${copy.dots[dot.kind]}`}</span>
        </li>
      ))}
    </ol>
  );
}
