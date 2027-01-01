'use client';

import { copy } from '../../../src/copy';

export function SignOutButton() {
  async function signOut() {
    await fetch('/api/session', { method: 'DELETE' });
    window.location.assign('/login');
  }
  return (
    <button type="button" onClick={signOut} className="tap-target rounded bg-no-bg px-4 text-on-button">
      {copy.signOut}
    </button>
  );
}
