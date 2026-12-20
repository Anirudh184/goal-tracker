import { describe, expect, it } from 'vitest';
import { addDays, closesAt, dayNumber, isCalendarDate, defaultEndDate, isOpen, todayInZone, trackingStart } from './dates.js';

const TZ = 'Asia/Kolkata';
const EVENING = '23:00';
// Builds an instant from a wall-clock time in the owner's zone (Asia/Kolkata is UTC+5:30, no daylight saving).
const at = (date: string, time: string): Date => new Date(`${date}T${time}:00+05:30`);

describe('todayInZone', () => {
  it('uses the owner time zone, not UTC', () => {
    // 20:00 UTC on the 20th is 01:30 on the 21st in Kolkata.
    expect(todayInZone(new Date('2026-12-20T20:00:00Z'), TZ)).toBe('2026-12-21');
  });
});

describe('trackingStart (Terms)', () => {
  it('is the day added when the start date is earlier', () => {
    expect(trackingStart('2026-12-01', at('2026-12-18', '15:00'), TZ, EVENING)).toBe('2026-12-18');
  });

  it('is the next day when added after the evening time', () => {
    expect(trackingStart('2026-12-01', at('2026-12-18', '23:30'), TZ, EVENING)).toBe('2026-12-19');
  });

  it('is the start date when it is in the future', () => {
    expect(trackingStart('2027-01-04', at('2026-12-18', '15:00'), TZ, EVENING)).toBe('2027-01-04');
  });

  it('stays the same day just before the evening time', () => {
    expect(trackingStart('2026-12-18', at('2026-12-18', '22:59'), TZ, EVENING)).toBe('2026-12-18');
  });
});

describe('defaultEndDate (Goal format)', () => {
  it('is 3 calendar months after the start date', () => {
    expect(defaultEndDate('2026-12-18', '2026-12-18')).toBe('2027-03-18');
  });

  it('uses the last day of a shorter month', () => {
    expect(defaultEndDate('2026-11-30', '2026-11-30')).toBe('2027-02-28');
  });

  it('counts from today when the start date is in the past', () => {
    expect(defaultEndDate('2026-09-01', '2026-12-18')).toBe('2027-03-18');
  });

  it('counts from the start date when it is in the future', () => {
    expect(defaultEndDate('2027-01-04', '2026-12-18')).toBe('2027-04-04');
  });
});

describe('isOpen (Terms: open day)', () => {
  it('is open from its midnight', () => {
    expect(isOpen('2026-12-20', at('2026-12-20', '00:00'), TZ, EVENING)).toBe(true);
  });

  it('is not open before its midnight', () => {
    expect(isOpen('2026-12-20', at('2026-12-19', '23:59'), TZ, EVENING)).toBe(false);
  });

  it('is still open at 12:20 AM on the next day', () => {
    expect(isOpen('2026-12-20', at('2026-12-21', '00:20'), TZ, EVENING)).toBe(true);
  });

  it('is open one minute before the evening time on the next day', () => {
    expect(isOpen('2026-12-20', at('2026-12-21', '22:59'), TZ, EVENING)).toBe(true);
  });

  it('closes at the evening time on the next day (NTF-02)', () => {
    expect(isOpen('2026-12-20', at('2026-12-21', '23:00'), TZ, EVENING)).toBe(false);
    expect(isOpen('2026-12-20', at('2026-12-21', '23:01'), TZ, EVENING)).toBe(false);
  });

  it('follows the evening time setting', () => {
    expect(isOpen('2026-12-20', at('2026-12-21', '20:30'), TZ, '20:00')).toBe(false);
  });
});

describe('dayNumber (DSH-04)', () => {
  it('shows "Day 1 of 91" on the start date of a 3-month goal', () => {
    expect(dayNumber('2026-12-18', '2027-03-18', '2026-12-18')).toEqual({ day: 1, of: 91 });
  });

  it('counts from the start date with both ends included', () => {
    expect(dayNumber('2026-12-01', '2027-03-18', '2026-12-18')).toMatchObject({ day: 18 });
    expect(dayNumber('2026-12-18', '2027-03-18', '2027-03-18')).toEqual({ day: 91, of: 91 });
  });

  it('is zero or negative before the goal starts', () => {
    expect(dayNumber('2027-01-04', '2027-04-04', '2026-12-18').day).toBeLessThanOrEqual(0);
  });
});

describe('closesAt (NTF-02)', () => {
  it('is the evening time on the next calendar day', () => {
    expect(closesAt('2026-12-20', TZ, EVENING).toISOString()).toBe(at('2026-12-21', '23:00').toISOString());
  });

  it('agrees with isOpen: open the moment before, closed at that instant', () => {
    const closes = closesAt('2026-12-20', TZ, EVENING);
    expect(isOpen('2026-12-20', new Date(closes.getTime() - 1), TZ, EVENING)).toBe(true);
    expect(isOpen('2026-12-20', closes, TZ, EVENING)).toBe(false);
  });
});

describe('addDays', () => {
  it('moves across months and years', () => {
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
  });
});

describe('isCalendarDate', () => {
  it('accepts real dates written YYYY-MM-DD only', () => {
    expect(isCalendarDate('2028-02-29')).toBe(true);
    for (const bad of ['2027-02-29', '2027-13-01', '2027-1-1', 'soon', '']) {
      expect(isCalendarDate(bad)).toBe(false);
    }
  });
});
