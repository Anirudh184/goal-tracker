'use client';

import { useState } from 'react';
import { copy } from '../../../../src/copy';

/** Asks first, naming the goal. There is no way back, and no control that offers one (GOAL-08). */
export function ArchiveButton({ id, title }: { id: string; title: string }) {
  const [asking, setAsking] = useState(false);
  const [failure, setFailure] = useState('');

  async function archive() {
    const response = await fetch(`/api/goals/${id}/archive`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ confirm: true }),
    }).catch(() => null);
    if (response?.ok || response?.status === 409) return window.location.assign('/');
    setFailure(copy.goals.saveFailed);
  }

  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="tap-target rounded border border-muted-text px-4"
      >
        {copy.goals.archive}
      </button>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <p>{copy.goals.archiveConfirm(title)}</p>
      <button type="button" onClick={archive} className="tap-target rounded bg-no-bg text-on-button">
        {copy.goals.archiveYes}
      </button>
      <button
        type="button"
        onClick={() => setAsking(false)}
        className="tap-target rounded border border-muted-text"
      >
        {copy.goals.archiveNo}
      </button>
      {failure && <p role="status">{failure}</p>}
    </div>
  );
}
