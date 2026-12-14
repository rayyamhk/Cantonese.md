import { describe, expect, it } from 'vitest';
import {
  addDays,
  countDays,
  describeCountdown,
  describeDate,
  getDay,
  getDayEnd,
  getDayNumber,
  getFirstDay,
  getScheduledEntry,
  isDay,
} from './dailySchedule';

describe('Hong Kong daily calendar helpers', () => {
  it.each([
    ['2026-12-11T15:59:59.999Z', '2026-12-11'],
    ['2026-12-11T16:00:00.000Z', '2026-12-12'],
    ['2026-12-31T16:00:00.000Z', '2027-01-01'],
    ['2027-07-01T16:00:00.000Z', '2027-07-02'],
  ])('should resolve %s to %s in Hong Kong', (time, day) => {
    expect(getDay(Date.parse(time))).toBe(day);
  });

  it('should compute Hong Kong midnight for getDayEnd', () => {
    expect(getDayEnd('2026-12-11')).toBe(
      Date.parse('2026-12-11T16:00:00.000Z'),
    );
  });

  it.each([
    ['2026-12-11', true],
    ['2028-02-29', true],
    ['2027-02-29', false],
    ['2026-13-01', false],
    ['not-a-day', false],
  ])('should validate isDay(%s) as %s', (text, expected) => {
    expect(isDay(text)).toBe(expected);
  });

  it('should add and count days accurately', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(countDays('2026-12-11', '2026-12-14')).toBe(3);
  });

  it('should count day numbers from 1 January', () => {
    expect(getDayNumber('2026-01-01')).toBe(1);
    expect(getDayNumber('2026-12-11')).toBe(345);
    expect(getDayNumber('2028-12-31')).toBe(366);
  });
});

describe('getScheduledEntry', () => {
  const schedule = {
    '2026-12-11': '餐 caan1',
    '2027-02-03': '早 zou2',
    '2027-12-10': '山 saan1',
    '2028-02-03': '好 hou2',
  };

  it('should return the exact day entry when present', () => {
    expect(getScheduledEntry(schedule, '2026-12-11')).toBe('餐 caan1');
  });

  it('should fall back to the latest earlier year with the same date', () => {
    expect(getScheduledEntry(schedule, '2029-02-03')).toBe('好 hou2');
    expect(getScheduledEntry(schedule, '2030-12-10')).toBe('山 saan1');
  });

  it('should fall back to the first entry for an unseen 29 February or early date', () => {
    expect(getScheduledEntry(schedule, '2028-02-29')).toBe('餐 caan1');
    expect(getScheduledEntry(schedule, '2020-01-01')).toBe('餐 caan1');
  });

  it('should return undefined for an empty schedule', () => {
    expect(getScheduledEntry({}, '2026-12-11')).toBeUndefined();
  });
});

describe('getFirstDay', () => {
  const now = Date.parse('2026-12-14T12:00:00.000Z');

  it('should accept ?date= in development mode', () => {
    expect(getFirstDay('?date=2028-02-29', now, true)).toBe('2028-02-29');
  });

  it('should ignore invalid ?date= or production mode', () => {
    expect(getFirstDay('?date=2027-02-29', now, true)).toBe('2026-12-14');
    expect(getFirstDay('?date=2028-02-29', now, false)).toBe('2026-12-14');
  });
});

describe('describeDate and describeCountdown', () => {
  it('should describe the date with day number', () => {
    expect(describeDate('2026-12-11')).toBe('第 345 題・2026年12月11日');
  });

  it('should round partial seconds up in countdown', () => {
    expect(describeCountdown(1)).toBe('下一條題目會喺00:00:01後出現');
    expect(describeCountdown(3661_000)).toBe('下一條題目會喺01:01:01後出現');
  });
});
