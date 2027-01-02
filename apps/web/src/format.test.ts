import { describe, expect, it } from 'vitest';
import {
  bannerText,
  dateHeading,
  estimate,
  estimateText,
  lastMessageText,
  scoringStartText,
  timeText,
} from './format';

const ZONE = 'Asia/Kolkata';
/** 11:00 PM on 1 January 2027 in Asia/Kolkata. */
const elevenPm = new Date('2027-01-01T17:30:00Z');

// DSH-05 (banner), research.md decisions A and B.
describe('estimate: five seconds a question, rounded up to whole minutes, at least one', () => {
  it.each([
    [0, 1],
    [1, 1],
    [12, 1],
    [13, 2],
    [24, 2],
    [25, 3],
  ])('%i questions take %i minutes', (questions, minutes) => {
    expect(estimate(questions)).toBe(minutes);
  });

  it('says it in words', () => {
    expect(estimateText(1)).toBe('about a minute');
    expect(estimateText(2)).toBe('about 2 minutes');
  });

  it('builds the banner line with the goal count', () => {
    expect(bannerText(3, 1)).toBe('3 goals · about a minute');
    expect(bannerText(1, 1)).toBe('1 goal · about a minute');
    expect(bannerText(5, 2)).toBe('5 goals · about 2 minutes');
  });
});

describe('scoringStartText (research.md B)', () => {
  it('says tonight when the first scored day is today', () => {
    expect(scoringStartText('2027-01-02', '2027-01-02')).toBe('Scoring starts tonight.');
  });
  it('names the day when it is later', () => {
    expect(scoringStartText('2027-01-04', '2027-01-02')).toBe('Scoring starts on 4 January.');
    expect(scoringStartText('2027-01-03', '2027-01-02')).toBe('Scoring starts on 3 January.');
  });
});

describe('lastMessageText (research.md, Decision 11)', () => {
  it('leaves the line out when nothing has arrived', () => {
    expect(lastMessageText(null, elevenPm, ZONE)).toBeNull();
  });
  it('says today, yesterday, or the date, in the owner\'s zone', () => {
    const now = new Date('2027-01-02T10:00:00Z'); // 3:30 PM on 2 January
    expect(lastMessageText(new Date('2027-01-02T04:00:00Z'), now, ZONE)).toBe('today at 9:30 AM');
    expect(lastMessageText(elevenPm, now, ZONE)).toBe('yesterday at 11:00 PM');
    expect(lastMessageText(new Date('2026-12-30T17:30:00Z'), now, ZONE)).toBe('on 30 December at 11:00 PM');
  });
  it('uses the owner\'s calendar day, not UTC', () => {
    // 12:10 AM on 2 January in Kolkata is still 1 January in UTC.
    const at = new Date('2027-01-01T18:40:00Z');
    expect(lastMessageText(at, new Date('2027-01-02T10:00:00Z'), ZONE)).toBe('today at 12:10 AM');
  });
});

describe('dateHeading', () => {
  it('names the weekday, day and month', () => {
    expect(dateHeading('2027-01-02')).toBe('Saturday, 2 January');
    expect(dateHeading('2026-12-18')).toBe('Friday, 18 December');
  });
});

describe('timeText', () => {
  it('writes the evening time the way the designs do', () => {
    expect(timeText('23:00')).toBe('11:00 PM');
    expect(timeText('23:00:00')).toBe('11:00 PM');
    expect(timeText('23:30')).toBe('11:30 PM');
    expect(timeText('07:05')).toBe('7:05 AM');
    expect(timeText('00:00')).toBe('12:00 AM');
    expect(timeText('12:00')).toBe('12:00 PM');
  });
  it('drops the minutes when they are zero in the short form', () => {
    expect(timeText('23:00', { short: true })).toBe('11 PM');
    expect(timeText('23:30', { short: true })).toBe('11:30 PM');
  });
});
