import { describe, expect, it } from 'vitest';
import { extractGoalJson, MAX_INPUT_BYTES } from './extract.js';

const value = (text: string) => {
  const result = extractGoalJson(text);
  if (!result.ok) throw new Error(result.error.message);
  return result.json;
};
const problem = (text: string) => {
  const result = extractGoalJson(text);
  if (result.ok) throw new Error('expected a problem');
  return result.error.message;
};

describe('extractGoalJson (GOAL-02, QLT-07)', () => {
  it('reads JSON on its own', () => {
    expect(value('{"title": "Read"}')).toEqual({ title: 'Read' });
  });

  it('reads JSON inside a Markdown code block with chat text before and after', () => {
    const text = 'Here is your goal:\n\n```json\n{"title": "Read", "target": {"goal": 6}}\n```\n\nGood luck!';
    expect(value(text)).toEqual({ title: 'Read', target: { goal: 6 } });
  });

  it('is not confused by braces or quotes inside strings and chat text', () => {
    expect(value('Use {name} here. {"title": "a } \\" { b"} Done :}')).toEqual({ title: 'a } " { b' });
    expect(value('A stray { in the chat. {"title": "Read"}')).toEqual({ title: 'Read' });
  });

  it('refuses text with no JSON object', () => {
    for (const text of ['', 'just chat', '[1, 2]', 'a {brace} in chat']) {
      expect(problem(text)).toBe('No JSON object was found.');
    }
  });

  it('refuses two objects', () => {
    expect(problem('{"title": "a"}\nand\n{"title": "b"}')).toBe(
      'There is more than one JSON object. Paste one goal at a time.',
    );
  });

  it('says the JSON has a mistake, without reading its inner objects as the goal', () => {
    const broken = 'The JSON has a mistake, such as a missing or extra comma, quote or bracket.';
    expect(problem('{"title": "a",}')).toBe(broken);
    expect(problem('{"title": "a", "questions": [{"text": "b"}]')).toBe(broken);
  });

  it('refuses input over 100 KB before parsing it', () => {
    const atLimit = `{"a":"${'x'.repeat(MAX_INPUT_BYTES - 8)}"}`;
    expect(Buffer.byteLength(atLimit)).toBe(MAX_INPUT_BYTES);
    expect(extractGoalJson(atLimit).ok).toBe(true);
    expect(problem(`${atLimit} `)).toBe('This is over 100 KB, which is too big for a goal.');
    // Counted in bytes: each of these characters takes three.
    expect(problem('€'.repeat(40_000))).toBe('This is over 100 KB, which is too big for a goal.');
  });

  it('keeps markup as plain text', () => {
    const text = '<script>alert(1)</script>';
    expect(value(JSON.stringify({ title: text }))).toEqual({ title: text });
  });
});
