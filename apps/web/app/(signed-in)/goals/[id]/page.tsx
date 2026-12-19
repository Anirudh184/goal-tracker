import { getGoal } from '@goal-tracker/db';
import { notFound } from 'next/navigation';
import { requireSession } from '../../../../src/auth/guard';
import { copy } from '../../../../src/copy';
import { getDb } from '../../../../src/db';
import { ArchiveButton } from './ArchiveButton';

export default async function GoalPage({ params }: { params: Promise<{ id: string }> }) {
  await requireSession();
  const goal = await getGoal(getDb(), (await params).id);
  if (!goal) notFound();
  return (
    <main className="mx-auto max-w-xl p-4 break-words">
      <h1 className="mb-4 text-xl font-semibold">{goal.title}</h1>
      {goal.state === 'active' ? (
        <ArchiveButton id={goal.id} title={goal.title} />
      ) : (
        <p>{copy.goals.archived}</p>
      )}
    </main>
  );
}
