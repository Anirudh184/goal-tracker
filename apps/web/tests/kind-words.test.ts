import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Constitution VII: the app never shows the words streak, broken, failed, lost or missed.
const FORBIDDEN = /\b(streak|broken|failed|lost|missed)\b/i;

// Every file that holds text the owner can read. Test files are not scanned.
const FILES = [
  '../src/copy.ts',
  '../../../packages/notifications/src/wording.ts',
  '../../../packages/goal-format/src/messages.ts',
];

function withoutComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

function stringLiterals(source: string): string[] {
  const found: string[] = [];
  const pattern = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g;
  for (const match of withoutComments(source).matchAll(pattern)) {
    found.push(match[1] ?? match[2] ?? match[3] ?? '');
  }
  return found;
}

describe('kind words (Constitution VII)', () => {
  it('finds forbidden words in text, including inside longer sentences', () => {
    expect(FORBIDDEN.test('You failed today')).toBe(true);
    expect(FORBIDDEN.test('Your streak is broken')).toBe(true);
    expect(FORBIDDEN.test('Lost, Missed')).toBe(true);
    expect(FORBIDDEN.test('not answered')).toBe(false);
    expect(FORBIDDEN.test('Last message didn’t arrive')).toBe(false);
  });

  it('scans at least the web copy file', () => {
    expect(existsSync(new URL(FILES[0] as string, import.meta.url))).toBe(true);
  });

  for (const file of FILES) {
    it(`has none of the words in ${file.replace(/^(\.\.\/)+/, '')}`, () => {
      const url = new URL(file, import.meta.url);
      if (!existsSync(url)) return; // created by a later task, then scanned from then on
      const offending = stringLiterals(readFileSync(url, 'utf8')).filter((text) => FORBIDDEN.test(text));
      expect(offending).toEqual([]);
    });
  }
});
