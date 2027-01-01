import { describe, expect, it } from 'vitest';
import { isGoodDay, targetStatus } from './status.js';

describe('daily score and good day (STA-02, STA-03)', () => {
  it('counts 2 of 3 as a good day and 1 of 3 as not good', () => {
    expect(isGoodDay(2, 3)).toBe(true);
    expect(isGoodDay(1, 3)).toBe(false);
  });

  it('counts every due question equally', () => {
    expect(isGoodDay(3, 4)).toBe(true);
    expect(isGoodDay(2, 4)).toBe(false);
    expect(isGoodDay(4, 6)).toBe(true); // exactly two-thirds
    expect(isGoodDay(1, 1)).toBe(true);
    expect(isGoodDay(0, 1)).toBe(false);
  });
});

describe('status for the average of the last five scores (STA-03)', () => {
  it('is on track at exactly two-thirds', () => {
    expect(targetStatus([[2, 3], [2, 3], [2, 3], [2, 3], [2, 3]])).toBe('on_track');
    expect(targetStatus([[4, 6], [2, 3]])).toBe('on_track');
  });

  it('is slipping at exactly one-third, off track just below it', () => {
    expect(targetStatus([[1, 3], [1, 3], [1, 3]])).toBe('slipping');
    // 1/2 and 1/6 average to exactly one-third, with different denominators.
    expect(targetStatus([[1, 2], [1, 6]])).toBe('slipping');
    expect(targetStatus([[0, 1], [1, 3]])).toBe('off_track'); // 1/6
  });

  it('is slipping just below two-thirds', () => {
    // (2/3 + 2/3 + 2/3 + 2/3 + 1/2) / 5 is below two-thirds.
    expect(targetStatus([[2, 3], [2, 3], [2, 3], [2, 3], [1, 2]])).toBe('slipping');
  });

  it('uses only the last five scores and fewer when fewer exist', () => {
    expect(targetStatus([[0, 4], [4, 4], [4, 4], [4, 4], [4, 4], [4, 4]])).toBe('on_track');
    expect(targetStatus([[0, 4]])).toBe('off_track');
  });

  it('is not fooled by decimals', () => {
    // 0.1 + 0.2 style rounding must not matter: three scores of 2/3 average exactly 2/3.
    expect(targetStatus([[2, 3], [2, 3], [2, 3]])).toBe('on_track');
  });
});
