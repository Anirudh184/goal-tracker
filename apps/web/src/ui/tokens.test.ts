import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MIN_TAP_PX, colorPairs, contrastRatio, graphicPairs } from './tokens.js';

// QLT-05: text meets WCAG AA contrast (4.5:1 for normal text) and tap targets are at least 44 by 44 pixels.
describe('design tokens (QLT-05)', () => {
  it('computes contrast the way WCAG does', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1);
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
  });

  it('keeps every text and background pair at 4.5:1 or better', () => {
    expect(colorPairs.length).toBeGreaterThan(5);
    for (const pair of colorPairs) {
      expect(contrastRatio(pair.text, pair.background), pair.name).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('uses the dark palette of the designs, on the page and on cards (FR-014)', () => {
    const names = colorPairs.map((p) => p.name);
    for (const name of ['page', 'card', 'secondary', 'muted', 'chip', 'primary button', 'disabled button']) {
      expect(names, name).toContain(name);
    }
    expect(colorPairs.find((p) => p.name === 'page')).toMatchObject({ text: '#e8ecf1', background: '#0b0d10' });
    expect(colorPairs.find((p) => p.name === 'card')).toMatchObject({ background: '#14171c' });
  });

  it('shows the three statuses in green, yellow and orange, each readable (FR-015)', () => {
    const status = (name: string) => colorPairs.find((p) => p.name === name);
    expect(status('on track')?.text).toBe('#4ade80');
    expect(status('slipping')?.text).toBe('#fbbf24');
    expect(status('off track')?.text).toBe('#fb923c');
  });

  it('keeps every graphic that carries meaning at 3:1 or better (FR-003)', () => {
    expect(graphicPairs.map((g) => g.name)).toEqual(
      expect.arrayContaining(['good dot', 'not good diamond', 'not answered cross', 'still open ring', 'not scheduled dash', 'control border']),
    );
    for (const graphic of graphicPairs) {
      expect(contrastRatio(graphic.colour, graphic.background), graphic.name).toBeGreaterThanOrEqual(3);
    }
  });

  it('has the same colours in globals.css as in the token table', () => {
    const css = readFileSync(new URL('../../app/globals.css', import.meta.url), 'utf8').toLowerCase();
    for (const pair of colorPairs) {
      expect(css, `${pair.name} text`).toContain(pair.text.toLowerCase());
      expect(css, `${pair.name} background`).toContain(pair.background.toLowerCase());
    }
    for (const graphic of graphicPairs) {
      expect(css, `${graphic.name} colour`).toContain(graphic.colour.toLowerCase());
    }
  });

  it('is dark whatever the phone setting is (FR-014)', () => {
    const css = readFileSync(new URL('../../app/globals.css', import.meta.url), 'utf8');
    expect(css).toMatch(/color-scheme:\s*dark/);
  });

  it('requires tap targets of at least 44 by 44 pixels', () => {
    expect(MIN_TAP_PX).toBe(44);
    const css = readFileSync(new URL('../../app/globals.css', import.meta.url), 'utf8');
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toMatch(/min-width:\s*44px/);
  });
});
