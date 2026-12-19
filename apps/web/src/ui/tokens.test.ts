import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MIN_TAP_PX, colorPairs, contrastRatio } from './tokens.js';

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

  it('has the same colours in globals.css as in the token table', () => {
    const css = readFileSync(new URL('../../app/globals.css', import.meta.url), 'utf8').toLowerCase();
    for (const pair of colorPairs) {
      expect(css, `${pair.name} text`).toContain(pair.text.toLowerCase());
      expect(css, `${pair.name} background`).toContain(pair.background.toLowerCase());
    }
  });

  it('requires tap targets of at least 44 by 44 pixels', () => {
    expect(MIN_TAP_PX).toBe(44);
    const css = readFileSync(new URL('../../app/globals.css', import.meta.url), 'utf8');
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toMatch(/min-width:\s*44px/);
  });
});
