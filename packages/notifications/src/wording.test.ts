import { describe, expect, it } from 'vitest';
import { eveningLink, eveningWording, tagFor, testWording } from './wording.js';

const FORBIDDEN = /\b(streak|broken|failed|lost|missed)\b/i;

// NTF-01, NTF-04, Constitution VII
describe('eveningWording', () => {
  it('says "Two goals to answer. It takes about a minute." for two goals', () => {
    expect(eveningWording(2)).toEqual({ title: 'Two goals to answer.', body: 'It takes about a minute.' });
  });

  it('uses the singular for one goal and spells counts out up to nine', () => {
    expect(eveningWording(1).title).toBe('One goal to answer.');
    expect(eveningWording(3).title).toBe('Three goals to answer.');
    expect(eveningWording(9).title).toBe('Nine goals to answer.');
  });

  it('uses digits from ten', () => {
    expect(eveningWording(10).title).toBe('10 goals to answer.');
    expect(eveningWording(12).title).toBe('12 goals to answer.');
  });

  it('never uses a forbidden word', () => {
    for (let n = 1; n <= 12; n++) {
      const { title, body } = eveningWording(n);
      expect(`${title} ${body}`).not.toMatch(FORBIDDEN);
    }
    const test = testWording();
    expect(`${test.title} ${test.body}`).not.toMatch(FORBIDDEN);
  });
});

describe('testWording', () => {
  it('is short and plain', () => {
    expect(testWording()).toEqual({
      title: 'Test message',
      body: 'If you can read this, reminders will reach you.',
    });
  });
});

describe('eveningLink', () => {
  it('builds an absolute link to the check-in for the date from APP_URL', () => {
    expect(eveningLink('https://goals.example.com', '2026-12-18')).toBe(
      'https://goals.example.com/check-in?date=2026-12-18',
    );
  });

  it('copes with a trailing slash', () => {
    expect(eveningLink('https://goals.example.com/', '2026-12-18')).toBe(
      'https://goals.example.com/check-in?date=2026-12-18',
    );
  });
});

describe('tagFor (NTF-04)', () => {
  it('is fixed for the same kind, date and goal, so a resend replaces the first copy', () => {
    expect(tagFor('evening', '2026-12-18')).toBe(tagFor('evening', '2026-12-18'));
  });

  it('differs by date and by goal', () => {
    const base = tagFor('evening', '2026-12-18');
    expect(tagFor('evening', '2026-12-19')).not.toBe(base);
    expect(tagFor('evening', '2026-12-18', 'goal-1')).not.toBe(base);
    expect(tagFor('evening', '2026-12-18', 'goal-2')).not.toBe(tagFor('evening', '2026-12-18', 'goal-1'));
  });
});
