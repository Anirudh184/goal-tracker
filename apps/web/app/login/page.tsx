import { getOwner } from '@goal-tracker/db';
import { copy } from '../../src/copy';
import { getDb } from '../../src/db';
import { LogoTile } from '../../src/ui/Logo';
import { LoginForm } from './LoginForm';

export const dynamic = 'force-dynamic';

/** One password and nothing else (QLT-01). With none set, only the message (QLT-14). */
export default async function LoginPage() {
  const { passwordHash } = await getOwner(getDb());
  if (!passwordHash) return (
      <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 py-8">
        <p className="text-[15px] text-secondary-text">{copy.noPasswordSet}</p>
      </main>
    );
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-9 px-6 py-8">
      <div className="flex flex-col items-start gap-[18px]">
        <LogoTile size={64} />
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[30px] leading-9 font-bold tracking-tight">{copy.brand}</h1>
          <p className="text-[15px] leading-[22px] text-secondary-text">{copy.signInScreen.promise}</p>
        </div>
      </div>
      <LoginForm />
    </main>
  );
}
