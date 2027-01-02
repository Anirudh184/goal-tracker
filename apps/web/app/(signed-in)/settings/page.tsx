import { todayInZone } from '@goal-tracker/core';
import { getOwner, pushHealth } from '@goal-tracker/db';
import { now } from '@goal-tracker/db/clock';
import { cookies, headers } from 'next/headers';
import Link from 'next/link';
import { requireSession } from '../../../src/auth/guard';
import { SESSION_COOKIE, sessionExpiry } from '../../../src/auth/session';
import { dayMonth } from '../../../src/checkin/resultLine';
import { copy } from '../../../src/copy';
import { getDb } from '../../../src/db';
import { lastMessageText, timeText } from '../../../src/format';
import { BackLink } from '../../../src/ui/BackLink';
import { buttonClass } from '../../../src/ui/Button';
import { LogoTile } from '../../../src/ui/Logo';
import { TestMessageButton } from '../../../src/ui/TestMessageButton';
import { SignOutButton } from './SignOutButton';

const heading = 'text-xs font-semibold tracking-[0.06em] text-muted-text uppercase';
const card = 'rounded-2xl border border-card-border bg-card p-4';
const secondary = `${buttonClass('secondary')} !min-h-12 !rounded-xl !text-[15px]`;

export default async function SettingsPage() {
  await requireSession();
  const moment = now((await headers()).get('x-test-now'));
  const db = getDb();
  const [health, owner] = await Promise.all([pushHealth(db), getOwner(db)]);
  const expiry = sessionExpiry((await cookies()).get(SESSION_COOKIE)?.value, moment);
  const words = copy.settingsScreen;
  const last = lastMessageText(health.lastSuccessAt, moment, owner.timeZone);

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-2rem)] max-w-xl flex-col gap-[22px] p-4 break-words">
      <BackLink href="/">{words.back}</BackLink>
      <h1 className="px-1 text-[30px] leading-9 font-bold tracking-tight">{words.title}</h1>

      <section className="flex flex-col gap-2.5">
        <h2 className={heading}>{words.reminders}</h2>
        <div className={`${card} flex flex-col gap-3.5`}>
          {health.phones === 0 ? (
            <>
              <p className="text-[15px] leading-[22px]">{copy.warnings.noPhone}</p>
              <div className="grid grid-cols-2 gap-2.5">
                <Link href="/setup" className={`${secondary} col-span-2`}>
                  {copy.setup.link}
                </Link>
                <TestMessageButton />
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-on-track-bg text-on-track-text"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
                    <path d="M11 18h2" />
                  </svg>
                </span>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[15px] font-semibold">{words.phoneGets}</span>
                  <span className="text-[13px] text-muted-text">
                    {words.every(timeText(owner.eveningTime))}
                  </span>
                </div>
              </div>
              {health.didNotArrive ? (
                <p className="text-[13px] leading-[19px] text-secondary-text">
                  {copy.warnings.didNotArrive}
                </p>
              ) : (
                last && (
                  <p className="text-[13px] leading-[19px] text-secondary-text">
                    {words.lastMessage(last)}
                  </p>
                )
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <TestMessageButton />
                <Link href="/setup" className={secondary}>
                  {words.setUpAgain}
                </Link>
              </div>
            </>
          )}
        </div>
      </section>

      <section className="flex flex-col gap-2.5">
        <h2 className={heading}>{words.thisPhone}</h2>
        <div className={`${card} flex items-center justify-between gap-3`}>
          <span className="text-sm leading-5 text-secondary-text">
            {expiry ? words.signedUntil(dayMonth(todayInZone(expiry, owner.timeZone))) : ''}
          </span>
          <SignOutButton />
        </div>
      </section>

      <div className="mt-auto flex items-center gap-3 px-1">
        <LogoTile size={36} />
        <span className="font-heading text-base font-bold tracking-tight">{copy.brand}</span>
      </div>
    </main>
  );
}
