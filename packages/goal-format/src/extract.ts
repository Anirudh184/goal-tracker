/**
 * Finds the one JSON object in pasted text, which may sit inside a Markdown code block or
 * have chat text around it (GOAL-02). Nothing here runs or renders the text (QLT-07).
 */
import { messages } from './messages.js';

export const MAX_INPUT_BYTES = 100 * 1024;
/** Stops text made mostly of brackets from taking long to scan. */
const MAX_ATTEMPTS = 200;

export interface FormatError {
  field: string;
  message: string;
}

export type ExtractResult = { ok: true; json: unknown } | { ok: false; error: FormatError };

const fail = (message: string): ExtractResult => ({ ok: false, error: { field: 'goal', message } });

/** The index of the brace that closes the one at `start`, or -1. Braces in strings do not count. */
function closingBrace(text: string, start: number): number {
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === '\\') i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return i;
  }
  return -1;
}

export function extractGoalJson(text: string): ExtractResult {
  if (new TextEncoder().encode(text).length > MAX_INPUT_BYTES) return fail(messages.tooLarge);

  const found: unknown[] = [];
  let start = text.indexOf('{');
  for (let attempts = 0; start !== -1; attempts++) {
    if (attempts === MAX_ATTEMPTS) return fail(messages.badJson);
    // `{` then a quote was meant as JSON. Anything else, such as {name}, is chat text.
    const meantAsJson = /^\{\s*["}]/.test(text.slice(start, start + 50));
    const end = closingBrace(text, start);
    let parsed: unknown;
    let valid = false;
    if (end !== -1) {
      try {
        parsed = JSON.parse(text.slice(start, end + 1));
        valid = true;
      } catch {
        valid = false;
      }
    }
    // A broken object is reported, not searched: its inner objects are not the goal.
    if (!valid && meantAsJson) return fail(messages.badJson);
    if (valid) found.push(parsed);
    start = text.indexOf('{', valid ? end + 1 : start + 1);
  }

  if (found.length === 0) return fail(messages.noObject);
  if (found.length > 1) return fail(messages.severalObjects);
  return { ok: true, json: found[0] };
}
