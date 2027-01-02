'use client';

import { useState } from 'react';
import { copy } from '../copy';
import { Button } from './Button';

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
      <Button onClick={send} className="!min-h-12 !h-12 !rounded-xl !text-[15px] !font-semibold">
        {copy.sendTestMessage}
      </Button>
      <p role="status" className="col-span-2 text-[13px] leading-[19px] text-secondary-text empty:hidden">
        {message}
      </p>
    </>
  );
}
