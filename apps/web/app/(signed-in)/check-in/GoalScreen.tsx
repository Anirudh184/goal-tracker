'use client';

import Link from 'next/link';
import { useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { ResultCard } from '../../../src/checkin/ResultCard';
import type { DayView } from '../../../src/checkin/view';
import { copy } from '../../../src/copy';
import { ButtonLink } from '../../../src/ui/Button';

interface Props {
  goalId: string;
  title: string;
  date: string;
  today: string;
  /** "Today · Saturday" or "Yesterday · 20 December". */
  when: string;
  position: number;
  total: number;
  questions: { id: string; text: string }[];
  initialAnswers: Record<string, boolean>;
  initialView: DayView | null;
  nextHref: string;
  nextLabel: string;
  /** The quiet links under the main button. */
  footer?: ReactNode;
}

const noSubscribe = () => () => {};

/** One goal's questions. Each tap is sent at once, and there is no skip (CHK-01 to CHK-03). */
export function GoalScreen(props: Props) {
  const { goalId, date, today, questions } = props;
  const [chosen, setChosen] = useState(props.initialAnswers);
  const [view, setView] = useState(props.initialView);
  const [closed, setClosed] = useState(false);
  const [notSaved, setNotSaved] = useState(false);
  const ready = useSyncExternalStore(noSubscribe, () => true, () => false);
  const saved = useRef(props.initialAnswers);
  // Taps are sent one after another, so the latest one is also the last to arrive.
  const queue = useRef(Promise.resolve());

  function tap(questionId: string, value: boolean) {
    setChosen((current) => ({ ...current, [questionId]: value }));
    setNotSaved(false);
    queue.current = queue.current.then(async () => {
      const response = await fetch(`/api/check-ins/${goalId}/${date}/answers/${questionId}`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ value }),
        keepalive: true,
      }).catch(() => null);
      if (response?.ok) {
        saved.current = { ...saved.current, [questionId]: value };
        const next = (await response.json()) as DayView;
        setView(next.dayIsAnswered ? next : null);
        return;
      }
      // Show only what is really saved.
      setChosen(saved.current);
      if (response?.status === 409) setClosed(true);
      else setNotSaved(true);
    });
  }

  if (closed) {
    return (
      <div className="mt-4 flex flex-col items-start gap-2">
        <p role="status" className="rounded-xl border border-warning-border bg-warning-bg px-3.5 py-3 text-[13px] leading-[19px]">
          {copy.checkIn.closed}
        </p>
        <Link href="/check-in" className="tap-target inline-flex items-center text-link underline">
          {copy.checkIn.openToday}
        </Link>
      </div>
    );
  }

  const left = questions.filter((q) => chosen[q.id] === undefined).length;

  return (
    <div className="flex min-h-[calc(100dvh-2rem)] flex-col gap-5">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          aria-label={copy.checkInScreen.close}
          className="tap-target -ml-2.5 flex items-center justify-center text-muted-text"
        >
          <svg
            aria-hidden="true"
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </Link>
        <p className="text-[13px] font-medium text-muted-text">
          {copy.checkInScreen.goalOf(props.position, props.total)}
        </p>
        <span className="w-11" />
      </div>

      <div aria-hidden="true" className="flex gap-1.5">
        {Array.from({ length: props.total }, (_, i) => (
          <span
            key={i}
            className={`h-1 flex-1 rounded-sm ${i < props.position ? 'bg-primary' : 'bg-track'}`}
          />
        ))}
      </div>

      <div className="flex flex-col gap-1">
        <p className="text-[13px] font-medium text-muted-text">{props.when}</p>
        <h1 className="text-[26px] leading-8 font-bold tracking-tight">{props.title}</h1>
      </div>

      <div className="flex flex-col gap-3.5">
        {questions.map((q) => (
          <fieldset key={q.id} className="rounded-2xl border border-card-border bg-card p-4">
            <legend className="float-left mb-3 w-full p-0 text-base leading-[22px] font-medium text-card-text">
              {q.text}
            </legend>
            <div className="clear-both grid grid-cols-2 gap-2.5">
              {[true, false].map((value) => {
                const selected = chosen[q.id] === value;
                return (
                  <button
                    key={String(value)}
                    type="button"
                    disabled={!ready}
                    aria-pressed={selected}
                    onClick={() => tap(q.id, value)}
                    className={`tap-target h-[52px] rounded-xl border text-base font-semibold ${
                      selected
                        ? 'border-primary bg-primary text-on-primary'
                        : 'border-control bg-transparent text-page-text'
                    }`}
                  >
                    {value ? copy.yes : copy.no}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      {notSaved && (
        <p role="status" className="rounded-xl border border-warning-border bg-warning-bg px-3.5 py-3 text-[13px] leading-[19px]">
          {copy.checkIn.notSaved}
        </p>
      )}
      {view && (
        <ResultCard
          input={{ ...view, ...view.score, date, today }}
        />
      )}

      <div className="mt-auto flex flex-col gap-2">
        <ButtonLink href={props.nextHref} disabled={left > 0}>
          {left > 0 ? copy.checkInScreen.left(left) : props.nextLabel}
        </ButtonLink>
        {props.footer}
      </div>
    </div>
  );
}
