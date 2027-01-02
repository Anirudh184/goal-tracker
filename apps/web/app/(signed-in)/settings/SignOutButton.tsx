'use client';

import { copy } from '../../../src/copy';
import { Button } from '../../../src/ui/Button';

export function SignOutButton() {
  async function signOut() {
    await fetch('/api/session', { method: 'DELETE' });
    window.location.assign('/login');
  }
  return (
    <Button variant="secondary" onClick={signOut} className="!w-auto !min-h-11 px-4">
      {copy.signOut}
    </Button>
  );
}
