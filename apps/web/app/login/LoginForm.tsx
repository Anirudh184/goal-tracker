'use client';

import { useState, useSyncExternalStore, type FormEvent } from 'react';
import { copy } from '../../src/copy';
import { Button } from '../../src/ui/Button';

const noSubscribe = () => () => {};

export function LoginForm() {
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  // False in the server's HTML, so the form cannot be sent before the script has loaded.
  const ready = useSyncExternalStore(noSubscribe, () => true, () => false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    const response = await fetch('/api/session', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ password }),
    }).catch(() => null);
    if (response?.ok) return window.location.assign('/');
    if (response?.status === 429) {
      const { retryAfterSeconds } = (await response.json()) as { retryAfterSeconds: number };
      setMessage(copy.signInWait(Math.ceil(retryAfterSeconds / 60)));
    } else {
      setMessage(response?.status === 401 ? copy.wrongPassword : copy.signInUnreachable);
    }
    setBusy(false);
  }

  return (
    <form method="post" onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="text-sm font-medium text-chip-text">
          {copy.password}
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="h-[52px] rounded-xl border border-control bg-card px-4 text-base text-page-text"
        />
      </div>
      <Button type="submit" disabled={!ready || busy}>
        {copy.signIn}
      </Button>
      {message && <p role="alert">{message}</p>}
      <p className="text-[13px] leading-[19px] text-muted-text">{copy.signInScreen.stayIn}</p>
    </form>
  );
}
