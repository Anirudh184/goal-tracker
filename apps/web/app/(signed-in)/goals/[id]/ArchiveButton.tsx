'use client';

import { useState } from 'react';
import { copy } from '../../../../src/copy';
import { Button } from '../../../../src/ui/Button';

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
      <Button variant="secondary" onClick={() => setAsking(true)}>
        {copy.goalPage.archive}
      </Button>
    );
  }
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-card-border bg-card p-4">
      <p className="text-[15px] leading-[22px]">{copy.goals.archiveConfirm(title)}</p>
      <Button onClick={archive}>{copy.goals.archiveYes}</Button>
      <Button variant="secondary" onClick={() => setAsking(false)}>
        {copy.goals.archiveNo}
      </Button>
      {failure && <p role="status">{failure}</p>}
    </div>
  );
}
