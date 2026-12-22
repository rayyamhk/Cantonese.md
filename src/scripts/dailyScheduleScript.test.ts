// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTemporaryDirectory } from '@/testing/mocks/idiomEntries';
import {
  addYear,
  buildYearSchedule,
  formatSchedule,
  getScheduleRunningLow,
  listDays,
  listYearOfDays,
  runScheduleUpdate,
} from './dailyScheduleScript';

describe('yearly day listing', () => {
  it('should advance by one year, mapping 29 February to 28 February', () => {
    expect(addYear('2026-12-11')).toBe('2027-12-11');
    expect(addYear('2028-02-29')).toBe('2029-02-28');
  });

  it('should list every day inclusively in order', () => {
    expect(listDays('2026-12-30', '2027-01-02')).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ]);
  });

  it.each([
    ['without a 29 February', '2026-12-11', '2027-12-10', 365],
    ['with a 29 February', '2027-12-11', '2028-12-10', 366],
    ['starting on 29 February', '2028-02-29', '2029-02-28', 366],
  ])('should list a year of days %s', (_, today, last, count) => {
    const days = listYearOfDays(today);

    expect(days).toHaveLength(count);
    expect(days[0]).toBe(today);
    expect(days.at(-1)).toBe(last);
  });
});

describe('getScheduleRunningLow', () => {
  const options = {
    gameName: '測試遊戲',
    itemNoun: 'puzzles',
    command: 'pnpm update:test',
  };

  it('should return undefined when at least 60 days remain', () => {
    expect(
      getScheduleRunningLow({ '2027-02-12': 'a' }, '2026-12-14', options),
    ).toBeUndefined();
  });

  it('should handle singular and plural remaining days', () => {
    expect(
      getScheduleRunningLow({ '2026-12-15': 'a' }, '2026-12-14', options),
    ).toBe(
      '⚠️ 測試遊戲 has puzzles for 1 more day, until 2026-12-15. Run `pnpm update:test` to schedule a year from today.',
    );
    expect(
      getScheduleRunningLow({ '2026-12-20': 'a' }, '2026-12-14', options),
    ).toBe(
      '⚠️ 測試遊戲 has puzzles for 6 more days, until 2026-12-20. Run `pnpm update:test` to schedule a year from today.',
    );
  });

  it('should warn when the schedule has already expired', () => {
    expect(
      getScheduleRunningLow({ '2026-12-10': 'a' }, '2026-12-14', options),
    ).toBe(
      '⚠️ 測試遊戲 ran out of puzzles on 2026-12-10, and repeats those of earlier years. Run `pnpm update:test` to schedule a year from today.',
    );
  });
});

describe('buildYearSchedule', () => {
  it("should preserve today's valid entry, drop past days from output, and pass past days to pickEntry", () => {
    const seenPastDay: string[] = [];
    const refreshed = buildYearSchedule<string>({
      schedule: {
        '2026-12-10': 'past',
        '2026-12-11': 'kept',
        '2026-12-12': 'replaced',
      },
      today: '2026-12-11',
      getTodaysEntry: (schedule, today) => schedule[today],
      pickEntry: (usedAndRefreshed, day) => {
        if (day === '2026-12-12' && usedAndRefreshed['2026-12-10'] === 'past') {
          seenPastDay.push('past');
        }
        return `picked-${day}`;
      },
      formatMissingError: (day) => `missing ${day}`,
    });

    expect(Object.keys(refreshed)).toHaveLength(365);
    expect(refreshed['2026-12-10']).toBeUndefined();
    expect(refreshed['2026-12-11']).toBe('kept');
    expect(refreshed['2026-12-12']).toBe('picked-2026-12-12');
    expect(seenPastDay).toEqual(['past']);
  });

  it('should throw the formatted error when no entry can be picked for a day', () => {
    expect(() =>
      buildYearSchedule<string>({
        schedule: {},
        today: '2026-12-11',
        getTodaysEntry: () => undefined,
        pickEntry: () => undefined,
        formatMissingError: (day) => `nothing left for ${day}`,
      }),
    ).toThrow('nothing left for 2026-12-11');
  });
});

describe('formatSchedule and runScheduleUpdate', () => {
  let directory: string;

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    directory = createTemporaryDirectory();
    fs.writeFileSync(
      path.join(directory, 'syllables.json'),
      JSON.stringify({ zou2: { shown: '早', characters: '早' } }),
      'utf8',
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should format one day per line with custom entry formatting', () => {
    expect(
      formatSchedule({ '2026-12-11': 'a', '2026-12-12': 'b' }, (entry) =>
        JSON.stringify(entry),
      ),
    ).toBe('{\n  "2026-12-11": "a",\n  "2026-12-12": "b"\n}\n');
  });

  it('should write the refreshed schedule, warn when today was replaced, and log success', () => {
    const outputPath = path.join(directory, 'schedule.json');
    fs.writeFileSync(
      outputPath,
      JSON.stringify({ '2026-12-11': 'broken' }),
      'utf8',
    );
    const afterWrite = vi.fn();

    const code = runScheduleUpdate<string, number>(
      {
        syllablesPath: path.join(directory, 'syllables.json'),
        outputPath,
        today: '2026-12-11',
      },
      {
        prepare: (syllables) => Object.keys(syllables).length,
        refresh: () => ({ '2026-12-11': 'fresh', '2026-12-12': 'next' }),
        getTodaysEntry: () => undefined,
        formatEntry: (entry) => JSON.stringify(entry),
        todayReplacedWarning: '⚠️ replaced today',
        afterWrite,
        formatSuccess: ({ outputPath: out, today, lastDay }) =>
          `✅ ${out} ${today}..${lastDay}`,
      },
    );

    expect(code).toBe(0);
    expect(fs.readFileSync(outputPath, 'utf8')).toBe(
      '{\n  "2026-12-11": "fresh",\n  "2026-12-12": "next"\n}\n',
    );
    expect(console.log).toHaveBeenCalledWith('⚠️ replaced today');
    expect(afterWrite).toHaveBeenCalledWith({
      refreshed: { '2026-12-11': 'fresh', '2026-12-12': 'next' },
      context: 1,
      todaysKept: false,
    });
    expect(console.log).toHaveBeenLastCalledWith(
      `✅ ${outputPath} 2026-12-11..2026-12-12`,
    );
  });

  it('should leave the existing file untouched and return 1 when refresh throws', () => {
    const outputPath = path.join(directory, 'schedule.json');
    fs.writeFileSync(outputPath, '{"2026-12-11":"old"}\n', 'utf8');

    const code = runScheduleUpdate<string, null>(
      {
        syllablesPath: path.join(directory, 'syllables.json'),
        outputPath,
        today: '2026-12-11',
      },
      {
        prepare: () => null,
        refresh: () => {
          throw new Error('boom');
        },
        getTodaysEntry: () => undefined,
        formatEntry: (entry) => JSON.stringify(entry),
        todayReplacedWarning: '⚠️ replaced',
        formatSuccess: () => 'ok',
      },
    );

    expect(code).toBe(1);
    expect(fs.readFileSync(outputPath, 'utf8')).toBe('{"2026-12-11":"old"}\n');
    expect(console.error).toHaveBeenCalledWith('❌ boom. Wrote nothing.');
  });
});
