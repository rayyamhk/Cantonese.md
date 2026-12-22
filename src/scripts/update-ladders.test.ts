// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildSyllableDictionary } from '@/features/jyutping/lib/syllables';
import { createLadderMap } from '@/features/jyutpingLadder/lib/ladderMap';
import type { LadderSchedule } from '@/features/jyutpingLadder/lib/ladderSchedule';
import { createTemporaryDirectory } from '@/testing/mocks/idiomEntries';
import { createTestLookup } from '@/testing/mocks/syllableLookup';
import {
  findScheduleProblems,
  getDifficulty,
  getRunningLow,
  main,
  pickEnds,
  refreshSchedule,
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
const dictionary = createTestLookup(readings, syllables);
const map = createLadderMap(dictionary);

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

// Enough syllables for a year: every initial with every final and every tone.
// So two syllables are never more than 3 steps apart.
const gridSyllables = Object.fromEntries(
  ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k']
    .flatMap((initial) =>
      ['aa', 'i', 'o', 'u', 'e'].map((final) => initial + final),
    )
    .flatMap((letters) =>
      ['1', '2', '3', '4', '5', '6'].map((tone) => letters + tone),
    )
    .map((syllable, index) => [syllable, String.fromCodePoint(0x4e00 + index)]),
);
const gridReadings = Object.fromEntries(
  Object.entries(gridSyllables).map(([syllable, character]) => [
    character,
    [syllable],
  ]),
);
const gridDictionary = createTestLookup(gridReadings, gridSyllables);
const gridMap = createLadderMap(gridDictionary);
const show = (syllable: string) => `${gridSyllables[syllable]} ${syllable}`;

describe('refreshSchedule', () => {
  const refresh = (schedule: LadderSchedule, today: string) =>
    refreshSchedule(schedule, gridDictionary, gridMap, Math.random, today);
  const todays: [string, string] = [show('baa1'), show('pi2')];
  const getPairs = (schedule: LadderSchedule) =>
    Object.values(schedule).map((ends) => ends.toSorted().join());

  it.each([
    ['without a 29 February', '2026-12-11', '2027-12-10', 365],
    ['with one', '2027-12-11', '2028-12-10', 366],
    ['from one', '2028-02-29', '2029-02-28', 366],
  ])('should give a year from today, %s', (_, today, last, count) => {
    const days = Object.keys(refresh({}, today));

    expect(days).toHaveLength(count);
    expect(days[0]).toBe(today);
    expect(days.at(-1)).toBe(last);
    expect(days).toEqual(days.toSorted());
  });

  it("should keep today's ladder, and no other day", () => {
    const later: [string, string] = [show('maa1'), show('fi2')];

    const refreshed = refresh(
      { '2026-12-10': later, '2026-12-11': todays, '2026-12-12': later },
      '2026-12-11',
    );

    expect(refreshed).toMatchObject({ '2026-12-11': todays });
    expect(refreshed).not.toHaveProperty('2026-12-10');
    // Shown on the 10th, so its characters rest until 10 January
    const resting = Object.entries(refreshed)
      .filter(([day]) => day < '2027-01-10')
      .flatMap(([, ends]) => ends);
    expect(resting).not.toContain(later[0]);
    expect(resting).not.toContain(later[1]);
  });

  // What the page shows today then
  it("should keep the earlier year's ladder that today repeats past the end", () => {
    expect(refresh({ '2025-12-11': todays }, '2026-12-11')).toMatchObject({
      '2026-12-11': todays,
    });
  });

  it('should give today another ladder where its own no longer works', () => {
    const refreshed = refresh(
      { '2026-12-11': [show('baa1'), '丼 zing2'] },
      '2026-12-11',
    );

    expect(findScheduleProblems(refreshed, gridDictionary, gridMap)).toEqual(
      [],
    );
  });

  it('should repeat no pair, of the days gone by either', () => {
    const before = refresh({}, '2026-12-11');
    const after = refresh(before, '2027-12-01');
    const gone = Object.fromEntries(
      Object.entries(before).filter(([day]) => day < '2027-12-01'),
    );

    const pairs = getPairs({ ...gone, ...after });
    expect(new Set(pairs).size).toBe(pairs.length);
  });

  it('should say which day it has no ladder for', () => {
    expect(() =>
      refreshSchedule({}, dictionary, map, () => 0, '2026-12-20'),
    ).toThrow('No ladder left for 2026-12-22');
  });
});

describe('findScheduleProblems', () => {
  const find = (
    ends: [string, string],
    ownReadings: Record<string, string[]> = readings,
    ownSyllables: Record<string, string | null> = syllables,
  ) => {
    const own = createTestLookup(ownReadings, ownSyllables);
    return findScheduleProblems(
      { '2026-12-11': ends },
      own,
      createLadderMap(own),
    );
  };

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

  it('should still take a character that is no longer shown', () => {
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
        dictionary,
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
      '⚠️ 粵拼Ladder has ladders for 59 more days, until 2027-12-10. Run `pnpm update:ladders` to schedule a year from today.',
    ],
    [
      '2027-12-11',
      '⚠️ 粵拼Ladder ran out of ladders on 2027-12-10, and repeats those of earlier years. Run `pnpm update:ladders` to schedule a year from today.',
    ],
  ])('should warn with fewer than 60 days left, on %s', (today, warning) => {
    expect(getRunningLow(schedule, today)).toBe(warning);
  });
});

describe('main', () => {
  let directory: string;
  const write = (name: string, data: unknown) =>
    fs.writeFileSync(path.join(directory, name), JSON.stringify(data));
  const run = (
    shownCharacters: Record<string, string | null> = gridSyllables,
    sourceReadings = gridReadings,
  ) => {
    write(
      'syllables.json',
      buildSyllableDictionary(sourceReadings, shownCharacters),
    );
    return main({
      syllablesPath: path.join(directory, 'syllables.json'),
      outputPath: path.join(directory, 'schedule.json'),
      today: '2026-12-11', // A Friday
    });
  };
  const read = () =>
    fs.readFileSync(path.join(directory, 'schedule.json'), 'utf8');

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    directory = createTemporaryDirectory();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should write one day to a line, and say until when it runs', () => {
    write('schedule.json', {
      '2026-12-11': [show('baa1'), show('pi2')],
      '2026-12-12': [show('maa1'), show('fi2')],
    });

    expect(run()).toBe(0);

    const lines = read().split('\n');
    expect(lines).toHaveLength(365 + 3);
    expect(lines.slice(0, 2)).toEqual([
      '{',
      `  "2026-12-11": ["${show('baa1')}", "${show('pi2')}"],`,
    ]);
    expect(lines.at(-3)).toMatch(
      /^ {2}"2027-12-10": \["\S+ \w+", "\S+ \w+"\]$/,
    );
    expect(lines.slice(-2)).toEqual(['}', '']);
    expect(console.log).toHaveBeenLastCalledWith(
      `✅ Refreshed ${path.join(directory, 'schedule.json')}, from today, 2026-12-11, until 2027-12-10. Review the change, commit it, and deploy it today. On a later day, run this again first, or that day's ladder changes partway through it.`,
    );
  });

  it('should name the days that got a shorter ladder than their weekday asks for', () => {
    // Today's is 3 steps on a Friday too, but is kept
    write('schedule.json', { '2026-12-11': [show('baa1'), show('pi2')] });

    expect(run()).toBe(0);

    expect(console.log).toHaveBeenCalledWith(
      expect.stringMatching(
        /^⚠️ No ladder as long .* shorter one: 2026-12-12, 2026-12-13, 2026-12-16, /,
      ),
    );
  });

  it("should say so where today's ladder no longer works", () => {
    write('schedule.json', { '2026-12-11': [show('baa1'), '丼 zing2'] });

    expect(run()).toBe(0);

    expect(console.log).toHaveBeenCalledWith(
      "⚠️ Today's ladder no longer works, so it got another. Readers who finished it start over.",
    );
  });

  it('should report a year it cannot fill, and leave the file as it was', () => {
    write('schedule.json', { '2026-12-11': ['貓 maau1', '走 zau2'] });
    const before = read();

    expect(run(syllables, readings)).toBe(1);

    expect(read()).toBe(before);
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('No ladder left for 2026-12-'),
    );
  });
});
