import { requireSession } from '../../../../src/auth/guard';
import { GoalForm } from './GoalForm';

export default async function NewGoalPage() {
  await requireSession();
  return (
    <main className="mx-auto max-w-xl p-4">
      <GoalForm />
    </main>
  );
}
