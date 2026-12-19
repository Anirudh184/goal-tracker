import { requireSession } from '../../src/auth/guard';
import { copy } from '../../src/copy';

// Placeholder. The dashboard replaces it in the dashboard task (DSH-01 to DSH-08).
export default async function DashboardPage() {
  await requireSession();
  return <main className="p-4">{copy.appName}</main>;
}
