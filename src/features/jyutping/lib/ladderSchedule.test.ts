import { describe, expect, it } from 'vitest';
import {
  addDays,
  getDay,
  getDayEnd,
  getDayNumber,
  getScheduledEnds,
  type LadderSchedule,
} from './ladderSchedule';

describe('the day in Hong Kong', () => {
  it.each([
    ['2026-12-11T15:59:59.999Z', '2026-12-11'],
    ['2026-12-11T16:00:00.000Z', '2026-12-12'],
    ['2026-12-31T16:00:00.000Z', '2027-01-01'],
    // No summer time there, unlike in much of the world
    ['2027-07-01T16:00:00.000Z', '2027-07-02'],
  ])('should be, at %s, %s', (time, day) => {
    expect(getDay(Date.parse(time))).toBe(day);
  });

  it('should end at midnight there', () => {
    expect(getDayEnd('2026-12-11')).toBe(
      Date.parse('2026-12-11T16:00:00.000Z'),
    );
  });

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

  it.each([
    ['2026-12-31', 1, '2027-01-01'],
    ['2028-02-28', 1, '2028-02-29'],
    ['2027-02-28', 1, '2027-03-01'],
    ['2027-01-01', -1, '2026-12-31'],
  ])('should move %s by %i days to %s', (day, count, moved) => {
    expect(addDays(day, count)).toBe(moved);
  });
});

describe('getScheduledEnds', () => {
  const schedule: LadderSchedule = {
    '2026-12-11': ['貓 maau1', '狗 gau2'],
    '2027-02-03': ['天 tin1', '就 zau6'],
    '2027-12-10': ['交 gaau1', '走 zau2'],
    '2028-02-03': ['搞 gaau2', '貓 maau1'],
  };
  const starts = (day: string) => getScheduledEnds(schedule, day)?.[0];

  it("should give the day's start and target", () => {
    expect(getScheduledEnds(schedule, '2026-12-11')).toEqual([
      { character: '貓', syllable: 'maau1' },
      { character: '狗', syllable: 'gau2' },
    ]);
  });

  it('should give the same date of the latest earlier year past the end', () => {
    expect(starts('2028-12-10')).toMatchObject({ character: '交' });
    expect(starts('2031-12-10')).toMatchObject({ character: '交' });
    // 2028 rather than 2027
    expect(starts('2029-02-03')).toMatchObject({ character: '搞' });
  });

  it('should give the first ladder for 29 February where no earlier year has one', () => {
    expect(starts('2028-02-29')).toMatchObject({ character: '貓' });
  });

  it('should give the 29 February of an earlier year that has one', () => {
    const leapSchedule: LadderSchedule = {
      ...schedule,
      '2028-02-29': ['天 tin1', '狗 gau2'],
    };

    expect(getScheduledEnds(leapSchedule, '2032-02-29')?.[0]).toMatchObject({
      character: '天',
    });
  });

  // As on a device whose clock is wrong
  it('should give the first ladder before the schedule begins', () => {
    expect(starts('2020-05-05')).toMatchObject({ character: '貓' });
  });

  it('should give nothing from an empty schedule', () => {
    expect(getScheduledEnds({}, '2026-12-11')).toBeUndefined();
  });
});
