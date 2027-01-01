import type { Status } from '@goal-tracker/core';
import { copy } from '../copy';

// Colour, icon and word together, so status never depends on colour alone (DSH-02, QLT-05).
const LOOK: Record<Status, { icon: string; classes: string }> = {
  on_track: { icon: '✓', classes: 'bg-on-track-bg text-on-track-text' },
  slipping: { icon: '▲', classes: 'bg-slipping-bg text-slipping-text' },
  off_track: { icon: '✕', classes: 'bg-off-track-bg text-off-track-text' },
};

export function StatusBadge({ status, daysInStatus }: { status: Status; daysInStatus: number | null }) {
  const look = LOOK[status];
  return (
    <p className={`inline-flex items-center gap-2 rounded px-3 py-1 font-semibold ${look.classes}`}>
      <span aria-hidden="true">{look.icon}</span>
      <span>{copy.status[status]}</span>{' '}
      <span className="font-normal">
        {daysInStatus === null ? copy.status.new : copy.daysInStatus(daysInStatus)}
      </span>
    </p>
  );
}
