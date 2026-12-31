import { describe, expect, it } from 'vitest';
import {
  describeCountdown,
  describeDate,
  getDayNumber,
  getFirstDay,
  getScheduledEntry,
} from './dailySchedule';

describe('getDayNumber', () => {
  it.each([
    ['2026-01-01', 1],
    ['2026-12-11', 345],
    ['2026-12-31', 365],
    ['2027-01-01', 1],
    ['2028-02-29', 60],
    ['2028-12-31', 366],
  ])('should count %s from the first day of its year, as %i', (day, count) => {
    expect(getDayNumber(day)).toBe(count);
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

  it.each([
    [24 * 3600 * 1000, '下一題仲有 24:00:00'],
    [3_723_000, '下一題仲有 01:02:03'],
    [3_661_000, '下一題仲有 01:01:01'],
    // A second under way counts
    [999, '下一題仲有 00:00:01'],
    [1, '下一題仲有 00:00:01'],
  ])('should count down %i ms as %s', (time, shown) => {
    expect(describeCountdown(time)).toBe(shown);
  });
});
