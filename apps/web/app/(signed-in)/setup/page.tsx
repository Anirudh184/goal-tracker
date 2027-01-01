import { requireSession } from '../../../src/auth/guard';
import { copy } from '../../../src/copy';
import { TestMessageButton } from '../../../src/ui/TestMessageButton';
import { AllowNotifications } from './AllowNotifications';

export default async function SetupPage() {
  await requireSession();
  const steps = copy.setup.steps;
  const item = 'mt-4';
  return (
    <main className="mx-auto max-w-xl p-4 break-words">
      <h1 className="text-xl font-semibold">{copy.setup.title}</h1>
      <ol className="mt-4 list-decimal pl-6">
        <li className={item}>
          <h2 className="font-semibold">{steps.install.title}</h2>
          <p>{steps.install.text}</p>
        </li>
        <li className={item}>
          <h2 className="font-semibold">{steps.allow.title}</h2>
          <p className="mb-2">{steps.allow.text}</p>
          <AllowNotifications publicKey={process.env.VAPID_PUBLIC_KEY ?? ''} />
        </li>
        <li className={item}>
          <h2 className="font-semibold">{steps.battery.title}</h2>
          <p>{steps.battery.text}</p>
        </li>
        <li className={item}>
          <h2 className="font-semibold">{steps.dnd.title}</h2>
          <p>{steps.dnd.text}</p>
        </li>
        <li className={item}>
          <h2 className="font-semibold">{steps.test.title}</h2>
          <p className="mb-2">{steps.test.text}</p>
          <TestMessageButton />
        </li>
      </ol>
    </main>
  );
}
