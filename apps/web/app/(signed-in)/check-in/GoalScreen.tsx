'use client';

import { useRef, useState, useSyncExternalStore } from 'react';
import { resultLine } from '../../../src/checkin/resultLine';
import type { DayView } from '../../../src/checkin/view';
import { copy } from '../../../src/copy';

interface Props {
  goalId: string;
  title: string;
  date: string;
  today: string;
  questions: { id: string; text: string }[];
  initialAnswers: Record<string, boolean>;
  initialView: DayView | null;
  nextHref: string;
  nextLabel: string;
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
      <div className="mt-4">
        <p role="status">{copy.checkIn.closed}</p>
        <a href="/check-in" className="tap-target inline-flex items-center text-link underline">
          {copy.checkIn.openToday}
        </a>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-xl font-semibold">{props.title}</h1>
      {questions.map((q) => (
        <div key={q.id} role="group" aria-label={q.text} className="flex flex-col gap-2">
          <p>{q.text}</p>
          <div className="grid grid-cols-2 gap-3">
            {[true, false].map((value) => {
              const selected = chosen[q.id] === value;
              const colour = value ? 'bg-yes-bg' : 'bg-no-bg';
              return (
                <button
                  key={String(value)}
                  type="button"
                  disabled={!ready}
                  aria-pressed={selected}
                  onClick={() => tap(q.id, value)}
                  className={`tap-target min-h-14 rounded-lg border-2 text-lg ${
                    selected ? `${colour} border-page-text text-on-button font-semibold` : 'border-muted-text'
                  }`}
                >
                  {selected && <span aria-hidden="true">✓ </span>}
                  {value ? copy.yes : copy.no}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      {notSaved && <p role="status">{copy.checkIn.notSaved}</p>}
      {view && (
        <div aria-live="polite" className="flex flex-col items-start gap-3">
          <p>{resultLine({ ...view, ...view.score, date, today })}</p>
          <a
            href={props.nextHref}
            className="tap-target inline-flex items-center rounded bg-no-bg px-6 text-on-button"
          >
            {props.nextLabel}
          </a>
        </div>
      )}
    </div>
  );
}
