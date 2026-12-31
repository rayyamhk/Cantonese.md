import { describe, expect, it } from 'vitest';
import { addDays, countDays, getDay, getDayEnd, isDay } from './hongKongDay';

describe('Hong Kong days', () => {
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

  it.each([
    ['2026-12-31', 1, '2027-01-01'],
    ['2028-02-28', 1, '2028-02-29'],
    ['2027-02-28', 1, '2027-03-01'],
    ['2027-01-01', -1, '2026-12-31'],
  ])('should move %s by %i days to %s', (day, count, moved) => {
    expect(addDays(day, count)).toBe(moved);
  });

  it('should count days between two dates', () => {
    expect(countDays('2026-12-11', '2026-12-14')).toBe(3);
  });
});
