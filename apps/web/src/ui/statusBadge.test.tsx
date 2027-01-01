import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { StatusBadge } from './StatusBadge';

const statuses = ['on_track', 'slipping', 'off_track'] as const;
const html = (status: (typeof statuses)[number], daysInStatus: number | null) =>
  renderToStaticMarkup(<StatusBadge status={status} daysInStatus={daysInStatus} />);
const icon = (markup: string) => /<span[^>]*aria-hidden="true"[^>]*>(.*?)<\/span>/.exec(markup)?.[1];
const text = (markup: string) => markup.replace(/<[^>]*>/g, '');

// DSH-02, QLT-05: colour, icon and word together.
describe('StatusBadge (DSH-02, QLT-05)', () => {
  it('shows the word and the days in status', () => {
    expect(text(html('on_track', 12))).toContain('On track for 12 days');
    expect(text(html('slipping', 3))).toContain('Slipping for 3 days');
    expect(text(html('off_track', 2))).toContain('Off track for 2 days');
  });

  it('says "1 day" in the singular', () => {
    expect(text(html('slipping', 1))).toContain('Slipping for 1 day');
  });

  it('shows New instead of a number before the first scored or closed day', () => {
    const markup = text(html('on_track', null));
    expect(markup).toContain('On track');
    expect(markup).toContain('New');
    expect(markup).not.toContain('for');
  });

  it('has a different icon and a different colour class for each status', () => {
    const icons = statuses.map((s) => icon(html(s, 4)));
    expect(new Set(icons).size).toBe(3);
    expect(icons.every(Boolean)).toBe(true);
    const colours = statuses.map((s) => /(bg-[a-z-]+)/.exec(html(s, 4))?.[1]);
    expect(new Set(colours).size).toBe(3);
  });

  it('keeps the icon out of the accessible name, so the name is the word and days', () => {
    expect(html('on_track', 4)).toContain('aria-hidden="true"');
  });
});
