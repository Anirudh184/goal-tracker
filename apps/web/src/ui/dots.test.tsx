import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { copy } from '../copy';
import { Dots } from './Dots';

const kinds = ['good', 'not_good', 'not_answered', 'still_open', 'not_scheduled'] as const;
const dots = kinds.map((kind, i) => ({ date: `2026-12-1${i}`, kind }));
const markup = renderToStaticMarkup(<Dots dots={dots} />);

/** The shape markup inside each list item, without text. */
const shapes = [...markup.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map(
  (m) => /<svg.*?<\/svg>/.exec(m[1] ?? '')?.[0] ?? '',
);

// DSH-02, DSH-03, QLT-05: dots differ in shape as well as colour and each has a name.
describe('Dots (DSH-03, QLT-05)', () => {
  it('draws one dot per day', () => {
    expect(shapes).toHaveLength(5);
  });

  it('gives every kind a different shape, not only a different colour', () => {
    const stripped = shapes.map((s) => s.replace(/(class|fill|stroke|color)="[^"]*"/g, ''));
    expect(new Set(stripped).size).toBe(5);
  });

  it('names every dot with its date and kind, and hides the drawing from screen readers', () => {
    for (const [i, kind] of kinds.entries()) {
      expect(markup).toContain(`1${i} December: ${copy.dots[kind]}`);
    }
    expect(shapes.every((s) => s.includes('aria-hidden="true"'))).toBe(true);
  });

  it('is one list named "Last 14 days"', () => {
    expect(markup).toContain('aria-label="Last 14 days"');
  });

  it('shows an answered open day as good or not good, as the caller decides', () => {
    const answered = renderToStaticMarkup(<Dots dots={[{ date: '2026-12-18', kind: 'good' }]} />);
    expect(answered).toContain('18 December: Good day');
    expect(answered).not.toContain('Still open');
  });
});
