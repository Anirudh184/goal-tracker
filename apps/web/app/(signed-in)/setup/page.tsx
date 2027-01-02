import { requireSession } from '../../../src/auth/guard';
import { copy } from '../../../src/copy';
import { BackLink } from '../../../src/ui/BackLink';
import { PageHeader } from '../../../src/ui/PageHeader';
import { TestMessageButton } from '../../../src/ui/TestMessageButton';
import { AllowNotifications } from './AllowNotifications';

const step = 'flex flex-col gap-1.5 rounded-2xl border border-card-border bg-card p-4';

export default async function SetupPage() {
  await requireSession();
  const steps = copy.setup.steps;
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-5 p-4 break-words">
      <BackLink href="/settings">{copy.settingsScreen.title}</BackLink>
      <PageHeader title={copy.setup.title} />
      <ol className="flex flex-col gap-3">
        <li className={step}>
          <h2 className="text-base font-semibold text-card-text">{steps.install.title}</h2>
          <p className="text-[15px] leading-[22px] text-secondary-text">{steps.install.text}</p>
        </li>
        <li className={step}>
          <h2 className="text-base font-semibold text-card-text">{steps.allow.title}</h2>
          <p className="mb-2 text-[15px] leading-[22px] text-secondary-text">{steps.allow.text}</p>
          <AllowNotifications publicKey={process.env.VAPID_PUBLIC_KEY ?? ''} />
        </li>
        <li className={step}>
          <h2 className="text-base font-semibold text-card-text">{steps.battery.title}</h2>
          <p className="text-[15px] leading-[22px] text-secondary-text">{steps.battery.text}</p>
        </li>
        <li className={step}>
          <h2 className="text-base font-semibold text-card-text">{steps.dnd.title}</h2>
          <p className="text-[15px] leading-[22px] text-secondary-text">{steps.dnd.text}</p>
        </li>
        <li className={step}>
          <h2 className="text-base font-semibold text-card-text">{steps.test.title}</h2>
          <p className="mb-2 text-[15px] leading-[22px] text-secondary-text">{steps.test.text}</p>
          <div className="grid grid-cols-2 gap-2.5">
            <TestMessageButton />
          </div>
        </li>
      </ol>
    </main>
  );
}
