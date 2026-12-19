'use client';

import type { FormatError, NormalisedGoal } from '@goal-tracker/goal-format';
// Their own entry points, so the date rules stay out of the browser bundle.
import { MAX_INPUT_BYTES } from '@goal-tracker/goal-format/extract';
import { messages } from '@goal-tracker/goal-format/messages';
import { useState, useSyncExternalStore, type ChangeEvent } from 'react';
import { copy } from '../../../../src/copy';
import { GoalPreview } from './GoalPreview';

interface Preview {
  ok: boolean;
  goal?: NormalisedGoal;
  errors?: FormatError[];
  warnings: string[];
  duplicateOf?: string | null;
  activeGoalCount?: number;
}

const noSubscribe = () => () => {};
const FOCUS_WARNING_AT = 5;

const send = (url: string, body: object) =>
  fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => null);

export function GoalForm() {
  const [text, setText] = useState('');
  const [source, setSource] = useState<'paste' | 'file'>('paste');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [anyway, setAnyway] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const ready = useSyncExternalStore(noSubscribe, () => true, () => false);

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
      const { id } = (await response.json()) as { id: string };
      return window.location.assign(`/goals/${id}`);
    }
    // Something changed since the preview, such as the date or another goal. Show it again.
    if (response?.status === 422 || response?.status === 409) await check();
    else {
      setFailure(copy.goals.saveFailed);
      setBusy(false);
    }
  }

  const total = (preview?.activeGoalCount ?? 0) + 1;

  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        {copy.goals.json}
        <textarea
          rows={10}
          value={text}
          onChange={(e) => change(e.target.value, 'paste')}
          className="rounded border border-muted-text p-2 font-mono text-sm"
        />
      </label>
      <label className="flex flex-col gap-1">
        {copy.goals.file}
        <input type="file" accept=".json,application/json" onChange={choose} className="tap-target" />
      </label>
      <button
        type="button"
        onClick={check}
        disabled={!ready || busy || !text}
        className="tap-target rounded bg-no-bg text-on-button disabled:opacity-60"
      >
        {copy.goals.preview}
      </button>
      {failure && <p role="status">{failure}</p>}

      {preview?.errors && (
        <section aria-live="polite">
          <h2 className="font-semibold">{copy.goals.errorsTitle}</h2>
          <ul className="list-disc pl-5">
            {preview.errors.map((e, i) => (
              <li key={i}>
                {e.field} {e.message}
              </li>
            ))}
          </ul>
        </section>
      )}
      {preview && preview.warnings.length > 0 && (
        <section>
          <h2 className="font-semibold">{copy.goals.warningsTitle}</h2>
          <ul className="list-disc pl-5">
            {preview.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </section>
      )}
      {preview?.goal && (
        <>
          <GoalPreview goal={preview.goal} />
          {total >= FOCUS_WARNING_AT && <p>{copy.goals.focus(total)}</p>}
          {preview.duplicateOf && (
            <>
              <p>{copy.goals.duplicate(preview.goal.title)}</p>
              <label className="tap-target flex items-center gap-2">
                <input type="checkbox" checked={anyway} onChange={(e) => setAnyway(e.target.checked)} />
                {copy.goals.addAnyway}
              </label>
            </>
          )}
          <button
            type="button"
            onClick={save}
            disabled={busy || (Boolean(preview.duplicateOf) && !anyway)}
            className="tap-target rounded bg-yes-bg text-on-button disabled:opacity-60"
          >
            {copy.goals.save}
          </button>
        </>
      )}
    </div>
  );
}
