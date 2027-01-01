import { requireSession } from '../../../../src/auth/guard';
import { copy } from '../../../../src/copy';
import { GoalForm } from './GoalForm';

export default async function NewGoalPage() {
  await requireSession();
  return (
    <main className="mx-auto max-w-xl p-4">
      <h1 className="mb-4 text-xl font-semibold">{copy.goals.addTitle}</h1>
      <GoalForm />
    </main>
  );
}
