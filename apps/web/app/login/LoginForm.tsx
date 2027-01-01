'use client';

import { useState, useSyncExternalStore, type FormEvent } from 'react';
import { copy } from '../../src/copy';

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
    <form method="post" onSubmit={submit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        {copy.password}
        <input
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="tap-target rounded border border-muted-text px-3"
        />
      </label>
      <button
        type="submit"
        disabled={!ready || busy}
        className="tap-target rounded bg-no-bg text-on-button"
      >
        {copy.signIn}
      </button>
      {message && <p role="alert">{message}</p>}
    </form>
  );
}
