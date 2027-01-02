import type { Status } from '@goal-tracker/core';
import type { ReactNode } from 'react';
import { copy } from '../copy';

const icon = (children: ReactNode, fill = false) => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill={fill ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {children}
  </svg>
);

// Colour, icon and word together, so status never depends on colour alone (DSH-02, QLT-05).
const LOOK: Record<Status, { icon: ReactNode; classes: string }> = {
  on_track: { icon: icon(<path d="M5 12.5l4.5 4.5L19 7" />), classes: 'bg-on-track-bg text-on-track-text' },
  slipping: { icon: icon(<path d="M12 4l9 16H3z" />, true), classes: 'bg-slipping-bg text-slipping-text' },
  off_track: { icon: icon(<path d="M6 6l12 12M18 6L6 18" />), classes: 'bg-off-track-bg text-off-track-text' },
};

/** The status as a pill, and how long it has lasted beside it. */
export function StatusBadge({ status, daysInStatus }: { status: Status; daysInStatus: number | null }) {
  const look = LOOK[status];
  return (
    <p className="flex flex-wrap items-center gap-2">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full py-[5px] pr-2.5 pl-2 text-[13px] font-semibold ${look.classes}`}
      >
        <span aria-hidden="true" className="flex">
          {look.icon}
        </span>
        <span>{copy.status[status]}</span>
      </span>{' '}
      <span className="text-[13px] text-muted-text">
        {daysInStatus === null ? copy.status.new : copy.daysInStatus(daysInStatus)}
      </span>
    </p>
  );
}
