import { describe, expect, it } from 'vitest';
import { resultLine, smallStep, type ResultInput } from './resultLine';

const base: ResultInput = {
  good: 0,
  due: 4,
  status: 'on_track',
  previousStatus: 'on_track',
  nextStep: 'read at least one page.',
  date: '2026-12-21',
  today: '2026-12-21',
};
const line = (extra: Partial<ResultInput> = {}) => resultLine({ ...base, ...extra });

describe('result line (CHK-09)', () => {
  it('matches the sample', () => {
    expect(line()).toBe(
      "0 of 4 today. Still on track: one day like this does not change it. Tomorrow's small step: read at least one page.",
    );
  });

  it('has no small step after a good day', () => {
    expect(line({ good: 3, nextStep: null })).toBe('3 of 4 today. Still on track.');
  });

  it.each([
    ['slipping', 'slipping', null, 'Still slipping.'],
    ['off_track', 'off_track', null, 'Still off track.'],
    ['on_track', 'slipping', null, 'Moved up to on track.'],
    ['slipping', 'off_track', null, 'Moved up to slipping.'],
    ['slipping', 'on_track', null, 'Now slipping.'],
    ['off_track', 'slipping', null, 'Now off track.'],
  ] as const)('says %s after %s', (status, previousStatus, nextStep, sentence) => {
    expect(line({ good: 3, status, previousStatus, nextStep })).toBe(`3 of 4 today. ${sentence}`);
  });

  it('keeps "still slipping" short after a bad day', () => {
    expect(line({ status: 'slipping', previousStatus: 'slipping' })).toBe(
      "0 of 4 today. Still slipping. Tomorrow's small step: read at least one page.",
    );
  });

  it("names the date for yesterday, and the step is today's", () => {
    expect(line({ date: '2026-12-20' })).toBe(
      "0 of 4 on 20 December. Still on track: one day like this does not change it. Today's small step: read at least one page.",
    );
  });
});

describe('small step', () => {
  it('drops "Did you" and the question mark', () => {
    expect(smallStep('Did you read at least one page?')).toBe('read at least one page.');
    expect(smallStep('did you stretch?')).toBe('stretch.');
  });

  it('shows any other question as written', () => {
    expect(smallStep('Was the phone out of the bedroom?')).toBe('Was the phone out of the bedroom?');
    expect(smallStep('Didn’t you rest?')).toBe('Didn’t you rest?');
  });
});
