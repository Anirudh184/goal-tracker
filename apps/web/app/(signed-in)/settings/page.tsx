import { pushHealth } from '@goal-tracker/db';
import Link from 'next/link';
import { requireSession } from '../../../src/auth/guard';
import { copy } from '../../../src/copy';
import { getDb } from '../../../src/db';
import { TestMessageButton } from '../../../src/ui/TestMessageButton';
import { SignOutButton } from './SignOutButton';

export default async function SettingsPage() {
  await requireSession();
  const health = await pushHealth(getDb());
  return (
    <main className="mx-auto max-w-sm p-4">
      {health.phones === 0 && <p className="mb-4">{copy.warnings.noPhone}</p>}
      {health.didNotArrive && <p className="mb-4">{copy.warnings.didNotArrive}</p>}
      <p className="mb-4">
        <Link href="/setup" className="tap-target inline-flex items-center text-link underline">
          {copy.setup.link}
        </Link>
      </p>
      <div className="mb-8">
        <TestMessageButton />
      </div>
      <SignOutButton />
    </main>
  );
}
