'use client';

import type { DefaultedField, FormatError, NormalisedGoal } from '@goal-tracker/goal-format';
// Their own entry points, so the date rules stay out of the browser bundle.
import { MAX_INPUT_BYTES } from '@goal-tracker/goal-format/extract';
import { messages } from '@goal-tracker/goal-format/messages';
import Link from 'next/link';
import { useRef, useState, useSyncExternalStore, type ChangeEvent } from 'react';
import { copy } from '../../../../src/copy';
import { scoringStartText } from '../../../../src/format';
import { BackLink } from '../../../../src/ui/BackLink';
import { Button } from '../../../../src/ui/Button';
import { PageHeader } from '../../../../src/ui/PageHeader';
import { GoalPreview } from './GoalPreview';

interface Preview {
  ok: boolean;
  goal?: NormalisedGoal;
  errors?: FormatError[];
  warnings: string[];
  duplicateOf?: string | null;
  activeGoalCount?: number;
  defaulted?: DefaultedField[];
  today?: string;
  firstDay?: string | null;
}

const noSubscribe = () => () => {};
const FOCUS_WARNING_AT = 5;

const send = (url: string, body: object) =>
  fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => null);

/** A boxed note, for warnings and the focus reminder. */
function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="status"
      className="flex items-start gap-2.5 rounded-xl border border-warning-border bg-warning-bg px-3.5 py-3"
    >
      <svg
        aria-hidden="true"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#FBBF24"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="mt-px shrink-0"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v5M12 16.5v.5" />
      </svg>
      <div className="text-[13px] leading-[19px] text-page-text">{children}</div>
    </div>
  );
}

export function GoalForm() {
  const [text, setText] = useState('');
  const [source, setSource] = useState<'paste' | 'file'>('paste');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [anyway, setAnyway] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const ready = useSyncExternalStore(noSubscribe, () => true, () => false);
  const fileInput = useRef<HTMLInputElement>(null);
  const t = copy.addGoalScreen;

  function change(value: string, from: 'paste' | 'file') {
    setText(value);
    setSource(from);
    setPreview(null);
    setAnyway(false);
    setFailure('');
  }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    // Not read into the page when it is too big (QLT-07).
    if (file.size > MAX_INPUT_BYTES) {
      change('', 'file');
      setPreview({ ok: false, errors: [{ field: 'goal', message: messages.tooLarge }], warnings: [] });
    } else change(await file.text(), 'file');
  }

  async function check() {
    setBusy(true);
    setFailure('');
    setAnyway(false);
    const response = await send('/api/goals/preview', { text });
    if (response?.ok) setPreview((await response.json()) as Preview);
    else setFailure(copy.goals.saveFailed);
    setBusy(false);
  }

  async function save() {
    setBusy(true);
    const response = await send('/api/goals', { text, source, confirmDuplicate: anyway });
    if (response?.status === 201) {
      // Back to the list, where the new goal now shows.
      return window.location.assign('/');
    }
    // Something changed since the preview, such as the date or another goal. Show it again.
    if (response?.status === 422 || response?.status === 409) await check();
    else {
      setFailure(copy.goals.saveFailed);
      setBusy(false);
    }
  }

  const total = (preview?.activeGoalCount ?? 0) + 1;

  // The preview is its own screen. "Edit the JSON" goes back to the text, which is kept.
  if (preview?.goal) {
    const goal = preview.goal;
    return (
      <div className="flex min-h-[calc(100dvh-2rem)] flex-col gap-[18px]">
        <Link
          href="/goals/new"
          onClick={(e) => {
            e.preventDefault();
            setPreview(null);
            setAnyway(false);
          }}
          className="tap-target -ml-1 flex items-center gap-1 self-start text-sm font-medium text-muted-text"
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 6l-6 6 6 6" />
          </svg>
          {t.editJson}
        </Link>
        <PageHeader eyebrow={t.previewEyebrow} title={goal.title} />
        {preview.warnings.length > 0 && (
          <Notice>
            {preview.warnings.map((w, i) => (
              <p key={i}>{w}</p>
            ))}
          </Notice>
        )}
        <GoalPreview
          goal={goal}
          defaulted={preview.defaulted ?? []}
          today={preview.today ?? goal.startDate}
        />
        {total >= FOCUS_WARNING_AT && <Notice>{copy.goals.focus(total)}</Notice>}
        {preview.duplicateOf && (
          <div className="flex flex-col gap-1 rounded-2xl border border-card-border bg-card p-4">
            <p className="text-[15px]">{copy.goals.duplicate(goal.title)}</p>
            <label className="tap-target flex items-center gap-2 text-[15px]">
              <input
                type="checkbox"
                checked={anyway}
                onChange={(e) => setAnyway(e.target.checked)}
                className="size-5"
              />
              {copy.goals.addAnyway}
            </label>
          </div>
        )}
        <div className="mt-auto flex flex-col gap-2 pt-1.5">
          {failure && <p role="status">{failure}</p>}
          <Button
            onClick={save}
            disabled={busy || (Boolean(preview.duplicateOf) && !anyway)}
          >
            {t.add}
          </Button>
          {preview.firstDay && preview.today && (
            <p className="text-center text-[13px] text-muted-text">
              {scoringStartText(preview.firstDay, preview.today)}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100dvh-2rem)] flex-col gap-5">
      <BackLink href="/">{t.back}</BackLink>
      <PageHeader title={copy.goals.addTitle} />
      <p className="-mt-3.5 px-1 text-[15px] leading-[22px] text-secondary-text">{t.planner}</p>

      <div className="flex min-h-48 flex-1 flex-col gap-2">
        <label htmlFor="goal-json" className="text-sm font-medium text-chip-text">
          {t.label}
        </label>
        <textarea
          id="goal-json"
          spellCheck={false}
          value={text}
          onChange={(e) => change(e.target.value, 'paste')}
          className="min-h-40 flex-1 resize-none rounded-[14px] border border-control bg-card p-3.5 font-mono text-[13px] leading-5 whitespace-pre text-chip-text"
        />
        <p className="text-[13px] leading-[19px] text-muted-text">{t.note}</p>
      </div>

      {preview?.errors && (
        <section
          aria-live="polite"
          className="flex flex-col gap-1.5 rounded-2xl border border-card-border bg-card p-4"
        >
          <h2 className="text-[15px] font-semibold text-card-text">{copy.goals.errorsTitle}</h2>
          <ul className="list-disc pl-5 text-[14px] leading-5 text-secondary-text">
            {preview.errors.map((e, i) => (
              <li key={i}>
                {e.field} {e.message}
              </li>
            ))}
          </ul>
        </section>
      )}
      {preview && !preview.ok && preview.warnings.length > 0 && (
        <Notice>
          {preview.warnings.map((w, i) => (
            <p key={i}>{w}</p>
          ))}
        </Notice>
      )}

      <div className="flex flex-col gap-2.5">
        {failure && <p role="status">{failure}</p>}
        <Button onClick={check} disabled={!ready || busy || !text}>
          {t.preview}
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          onChange={choose}
          hidden
        />
        <Button variant="secondary" onClick={() => fileInput.current?.click()} disabled={!ready}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
            <path d="M14 3v5h5" />
          </svg>
          {t.chooseFile}
        </Button>
      </div>
    </div>
  );
}
