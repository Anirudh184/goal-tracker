'use client';

import { useState } from 'react';
import { copy } from '../copy';

/** Sends the test message and says what happened (NTF-05, NTF-06). */
export function TestMessageButton() {
  const [message, setMessage] = useState<string | null>(null);

  async function send() {
    setMessage(null);
    try {
      const response = await fetch('/api/push/test', { method: 'POST' });
      if (response.status === 409) return setMessage(copy.warnings.noPhone);
      if (response.status === 503) return setMessage(copy.setup.notConfigured);
      if (!response.ok) return setMessage(copy.setup.unreachable);
      const { count } = (await response.json()) as { count: number };
      setMessage(count > 0 ? copy.setup.testSent : copy.warnings.didNotArrive);
    } catch {
      setMessage(copy.setup.unreachable);
    }
  }

  return (
    <>
      <button type="button" onClick={send} className="tap-target rounded bg-yes-bg px-4 py-2 font-semibold text-on-button">
        {copy.sendTestMessage}
      </button>
      <p role="status" className="mt-2">
        {message}
      </p>
    </>
  );
}
