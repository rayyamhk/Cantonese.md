// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import { createLadderMap } from '@/features/jyutping/lib/jyutpingLadder';
import {
  addDays,
  type LadderSchedule,
} from '@/features/jyutping/lib/ladderSchedule';
import { ladderSyllables } from '@/features/jyutping/lib/ladderSyllables';
import { createTemporaryDirectory } from '@/testing/mocks/idiomEntries';
import {
  extendSchedule,
  findScheduleProblems,
  getDifficulty,
  getRunningLow,
  main,
  pickEnds,
} from './update-ladders';

// A row of syllables, each one part from the next and two from any other:
// maau1 → gaau1 → gaau2 → gau2 → zau2 → zau6
const readings = {
  貓: ['maau1'],
  交: ['gaau1'],
  搞: ['gaau2'],
  九: ['gau2'],
  走: ['zau2'],
  就: ['zau6'],
};
const syllables = {
  maau1: '貓',
  gaau1: '交',
  gaau2: '搞',
  gau2: '九',
  zau2: '走',
  zau6: '就',
};
const map = createLadderMap(readings, syllables);

describe('getDifficulty', () => {
  it.each([
    ['Monday', '2026-12-14', 3],
    ['Tuesday', '2026-12-15', 3],
    ['Wednesday', '2026-12-16', 4],
    ['Thursday', '2026-12-17', 4],
    ['Friday', '2026-12-18', 4],
    ['Saturday', '2026-12-19', 4],
    ['Sunday', '2026-12-20', 5],
  ])('should give a %s its steps', (_, day, steps) => {
    expect(getDifficulty(day)).toBe(steps);
  });
});

describe('pickEnds', () => {
  // A Sunday
  const pick = (schedule: LadderSchedule) =>
    pickEnds(schedule, '2026-12-20', map, () => 0);

  it("should pick a ladder of the day's steps", () => {
    // The row has one ladder of 5 steps
    expect(pick({})).toEqual(['貓 maau1', '就 zau6']);
  });

  it.each([
    ['the same way', ['貓 maau1', '就 zau6']],
    ['the other way', ['就 zau6', '貓 maau1']],
    // Shown with another character then
    ['by another character', ['猫 maau1', '就 zau6']],
  ] as [string, [string, string]][])(
    'should take a shorter ladder than a pair used %s, however long ago',
    (_, ends) => {
      expect(pick({ '2020-01-05': ends })).toEqual(['貓 maau1', '走 zau2']);
    },
  );

  it.each([
    ['31 days before', '2026-11-19', '貓 maau1'],
    ['30 days before', '2026-11-20', '交 gaau1'],
    ['30 days after', '2027-01-19', '交 gaau1'],
    ['31 days after', '2027-01-20', '貓 maau1'],
  ])(
    'should rest a character for 30 days: with 貓 used %s, on %s, start from %s',
    (_, day, start) => {
      expect(pick({ [day]: ['九 gau2', '貓 maau1'] })).toEqual([
        start,
        '就 zau6',
      ]);
    },
  );
});

describe('extendSchedule', () => {
  it('should fill only the missing days while there are any', () => {
    const schedule: LadderSchedule = {
      '2026-12-19': ['交 gaau1', '走 zau2'],
      '2026-12-21': ['搞 gaau2', '九 gau2'],
    };

    const filled = extendSchedule(schedule, map, () => 0, '2026-12-21');

    expect(Object.entries(filled)).toEqual([
      ['2026-12-19', ['交 gaau1', '走 zau2']],
      ['2026-12-20', ['貓 maau1', '就 zau6']],
      ['2026-12-21', ['搞 gaau2', '九 gau2']],
    ]);
  });

  it('should say which day it has no ladder for', () => {
    // 交 and 搞, which are left, are one step apart
    const schedule: LadderSchedule = {
      '2026-12-19': ['貓 maau1', '九 gau2'],
      '2026-12-21': ['走 zau2', '就 zau6'],
    };

    expect(() => extendSchedule(schedule, map, () => 0, '2026-12-21')).toThrow(
      'No ladder left for 2026-12-20',
    );
  });

  it('should start today with one year, then add one after the last day', () => {
    const realReadings = JSON.parse(
      fs.readFileSync('public/api/accepted-readings.json', 'utf8'),
    ) as AcceptedReadings;
    const realMap = createLadderMap(realReadings, ladderSyllables);

    const first = extendSchedule({}, realMap, Math.random, '2026-12-11');
    const firstDays = Object.keys(first);
    expect(firstDays).toHaveLength(365);
    expect(firstDays[0]).toBe('2026-12-11');
    expect(firstDays.at(-1)).toBe('2027-12-10');

    // Whatever today is. It has a 29 February in it.
    const second = extendSchedule(first, realMap, Math.random, '2030-01-01');
    const days = Object.keys(second);
    expect(days).toHaveLength(365 + 366);
    expect(days).toContain('2028-02-29');
    expect(days.at(-1)).toBe('2028-12-10');
    expect(days).toEqual(days.toSorted());
    // The first year is as it was
    expect(second).toMatchObject(first);
  }, 60_000);
});

describe('findScheduleProblems', () => {
  const find = (
    ends: [string, string],
    ownReadings: Record<string, string[]> = readings,
    ownSyllables: Record<string, string | null> = syllables,
  ) =>
    findScheduleProblems(
      { '2026-12-11': ends },
      ownReadings,
      createLadderMap(ownReadings, ownSyllables),
    );

  it('should find none in a ladder that works', () => {
    expect(find(['貓 maau1', '九 gau2'])).toEqual([]);
  });

  it('should name the day of a character that no longer reads its syllable', () => {
    expect(
      find(['貓 maau1', '九 gau2'], {
        ...readings,
        九: ['gau3'],
        狗: ['gau2'],
      }),
    ).toEqual(['2026-12-11: 九 does not read gau2']);
  });

  it('should still take a character that the table no longer shows', () => {
    const withAnother = { ...readings, 狗: ['gau2'] };

    expect(
      find(['貓 maau1', '九 gau2'], withAnother, { ...syllables, gau2: '狗' }),
    ).toEqual([]);
  });

  it('should still take a ladder once a rare syllable gets a character', () => {
    const withRare = { ...readings, 㐀: ['gaau3'] };

    expect(
      find(['貓 maau1', '九 gau2'], withRare, { ...syllables, gaau3: null }),
    ).toEqual([]);
    expect(
      find(['貓 maau1', '九 gau2'], withRare, { ...syllables, gaau3: '㐀' }),
    ).toEqual([]);
  });

  it('should name a ladder whose shortest route lost a syllable to null', () => {
    expect(
      find(['貓 maau1', '九 gau2'], readings, { ...syllables, gaau2: null }),
    ).toEqual([
      '2026-12-11: no shortest route from maau1 to gau2 goes through common syllables only',
    ]);
  });

  it('should name a ladder that is too short or too long', () => {
    expect(find(['貓 maau1', '搞 gaau2'])).toEqual([
      '2026-12-11: maau1 to gaau2 takes 2 steps, not 3 to 5',
    ]);
  });

  it('should name a line that is not two characters with their syllables', () => {
    expect(find(['貓', '九 gau2'])).toEqual([
      '2026-12-11: "貓" is not a character and its syllable',
    ]);
  });

  it('should name a day that does not exist', () => {
    expect(
      findScheduleProblems(
        { '2027-02-29': ['貓 maau1', '九 gau2'] },
        readings,
        map,
      ),
    ).toEqual(['2027-02-29: not a date']);
  });
});

describe('getRunningLow', () => {
  const schedule: LadderSchedule = { '2027-12-10': ['貓 maau1', '九 gau2'] };

  it.each([
    ['2027-10-11', undefined],
    [
      '2027-10-12',
      '⚠️ 粵拼Ladder has ladders for 59 more days, until 2027-12-10. Run `pnpm update:ladders` to add a year.',
    ],
    [
      '2027-12-11',
      '⚠️ 粵拼Ladder ran out of ladders on 2027-12-10, and repeats those of earlier years. Run `pnpm update:ladders` to add a year.',
    ],
  ])('should warn with fewer than 60 days left, on %s', (today, warning) => {
    expect(getRunningLow(schedule, today)).toBe(warning);
  });
});

describe('main', () => {
  let directory: string;
  const write = (name: string, data: unknown) =>
    fs.writeFileSync(path.join(directory, name), JSON.stringify(data));
  const run = () =>
    main({
      readingsPath: path.join(directory, 'readings.json'),
      outputPath: path.join(directory, 'schedule.json'),
      table: syllables,
      today: '2026-12-11',
      random: () => 0,
    });
  const read = () =>
    fs.readFileSync(path.join(directory, 'schedule.json'), 'utf8');

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    directory = createTemporaryDirectory();
    write('readings.json', readings);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should write one day to a line, and say what it added', () => {
    // The Sunday between is missing
    write('schedule.json', {
      '2026-12-19': ['交 gaau1', '走 zau2'],
      '2026-12-21': ['走 zau2', '交 gaau1'],
    });

    expect(run()).toBe(0);

    expect(read()).toBe(
      [
        '{',
        '  "2026-12-19": ["交 gaau1", "走 zau2"],',
        '  "2026-12-20": ["貓 maau1", "就 zau6"],',
        '  "2026-12-21": ["走 zau2", "交 gaau1"]',
        '}',
        '',
      ].join('\n'),
    );
    expect(console.log).toHaveBeenCalledWith(
      `✅ Added 1 day to ${path.join(directory, 'schedule.json')}, which now runs until 2026-12-21. Review the change, then commit it.`,
    );
  });

  it('should name the days that got a shorter ladder than their weekday asks for', () => {
    // Sunday 20 December is missing, and the one ladder of 5 steps is used
    const schedule: LadderSchedule = {
      '2026-11-15': ['貓 maau1', '就 zau6'],
      '2026-12-21': ['交 gaau1', '走 zau2'],
    };
    for (let day = '2026-11-16'; day < '2026-12-20'; day = addDays(day, 1)) {
      schedule[day] = ['交 gaau1', '走 zau2'];
    }
    write('schedule.json', schedule);

    expect(run()).toBe(0);

    expect(console.log).toHaveBeenCalledWith(
      '⚠️ No ladder as long as their weekday asks for was left for these days, which got a shorter one: 2026-12-20',
    );
  });

  it('should report a year it cannot fill, and leave the file as it was', () => {
    write('schedule.json', { '2026-12-18': ['貓 maau1', '走 zau2'] });
    const before = read();

    expect(run()).toBe(1);

    expect(read()).toBe(before);
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('No ladder left for 2026-12-'),
    );
  });

  it('should ask for broken days to be deleted first, and leave the file as it was', () => {
    write('schedule.json', { '2026-12-18': ['貓 maau1', '搞 gaau2'] });
    const before = read();

    expect(run()).toBe(1);

    expect(read()).toBe(before);
    expect(console.error).toHaveBeenCalledWith(
      expect.stringMatching(
        /Delete the lines of these days.*\n.*2026-12-18: maau1 to gaau2 takes 2 steps/,
      ),
    );
  });
});
