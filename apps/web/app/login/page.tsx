import { getOwner } from '@goal-tracker/db';
import { copy } from '../../src/copy';
import { getDb } from '../../src/db';
import { Logo } from '../../src/ui/Logo';
import { LoginForm } from './LoginForm';

export const dynamic = 'force-dynamic';

/** One password and nothing else (QLT-01). With none set, only the message (QLT-14). */
export default async function LoginPage() {
  const { passwordHash } = await getOwner(getDb());
  if (!passwordHash) return <main className="p-4">{copy.noPasswordSet}</main>;
  return (
    <main className="mx-auto max-w-sm p-4">
      <div className="mb-6">
        <Logo />
      </div>
      <LoginForm />
    </main>
  );
}
