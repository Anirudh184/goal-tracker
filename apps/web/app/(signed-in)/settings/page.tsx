import { requireSession } from '../../../src/auth/guard';
import { SignOutButton } from './SignOutButton';

export default async function SettingsPage() {
  await requireSession();
  return (
    <main className="mx-auto max-w-sm p-4">
      <SignOutButton />
    </main>
  );
}
