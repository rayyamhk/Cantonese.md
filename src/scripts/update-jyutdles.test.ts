// @vitest-environment node

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { JyutdleSchedule } from '@/features/jyutdle/lib/jyutdleSchedule';
import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import {
  buildSyllableDictionary,
  type ShownCharacters,
} from '@/features/jyutping/lib/syllables';
import { createTestLookup } from '@/testing/mocks/syllableLookup';
import {
  findJyutdleScheduleProblems,
  getJyutdleRunningLow,
  getPreferredLength,
  main,
  pickJyutdleTarget,
  refreshJyutdleSchedule,
} from './update-jyutdles';

const tempDirs: string[] = [];

afterEach(() => {
  vi.restoreAllMocks();
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('pickJyutdleTarget', () => {
  const eligible = [
    { character: '詩', syllable: 'si1' },
    { character: '早', syllable: 'zou2' },
    { character: '餐', syllable: 'caan1' },
    { character: '薑', syllable: 'goeng1' },
  ];

  it('should prefer the weekday length when available', () => {
    // 2026-12-14 is Monday → preferred length 3
    expect(getPreferredLength('2026-12-14')).toBe(3);
    expect(pickJyutdleTarget({}, '2026-12-14', eligible, () => 0)).toBe(
      '詩 si1',
    );
  });

  it('should fall back to another eligible length when preferred length is exhausted', () => {
    const schedule: JyutdleSchedule = { '2026-12-07': '詩 si1' };
    expect(pickJyutdleTarget(schedule, '2026-12-14', eligible, () => 0)).toBe(
      '早 zou2',
    );
  });

  it('should never repeat a syllable or reuse a character within 30 days', () => {
    const sameChar = [
      { character: '好', syllable: 'hou2' },
      { character: '好', syllable: 'hou3' },
      { character: '早', syllable: 'zou2' },
    ];
    const schedule: JyutdleSchedule = { '2026-12-10': '好 hou2' };

    expect(pickJyutdleTarget(schedule, '2026-12-15', sameChar, () => 0)).toBe(
      '早 zou2',
    );
  });
});

describe('findJyutdleScheduleProblems', () => {
  const readings: AcceptedReadings = {
    餐: ['caan1'],
    唔: ['m4'],
    硬: ['ngaang6'],
    夾: ['gep6'],
  };

  it('should report bad dates, bad format, disallowed lengths, and misreadings', () => {
    const problems = findJyutdleScheduleProblems(
      {
        'not-a-day': '餐 caan1',
        '2026-12-14': '餐',
        '2026-12-15': '唔 m4',
        '2026-12-16': '硬 ngaang6',
        '2026-12-17': '餐 can1',
        '2026-12-18': '餐 caan1',
      },
      createTestLookup(readings),
    );

    expect(problems).toEqual([
      'not-a-day: not a date',
      '2026-12-14: "餐" is not a character and its syllable',
      '2026-12-15: m4 has length 2, not 3 to 6',
      '2026-12-16: ngaang6 has length 7, not 3 to 6',
      '2026-12-17: 餐 does not read can1',
    ]);
  });

  it('should report a day whose syllable an earlier day already gave', () => {
    const problems = findJyutdleScheduleProblems(
      {
        '2026-12-14': '餐 caan1',
        '2026-12-15': '早 zou2',
        '2026-12-16': '餐 caan1',
      },
      createTestLookup({ ...readings, 早: ['zou2'] }),
    );

    expect(problems).toEqual([
      '2026-12-16: caan1 repeats the target of 2026-12-14',
    ]);
  });

  it('should report a day whose syllable 粵拼對照表 cannot build', () => {
    const problems = findJyutdleScheduleProblems(
      { '2026-12-19': '夾 gep6' },
      createTestLookup(readings),
    );

    expect(problems).toEqual([expect.stringMatching(/^2026-12-19: .*gep6/)]);
  });
});

describe('getJyutdleRunningLow', () => {
  it('should return nothing when at least 60 days remain', () => {
    expect(
      getJyutdleRunningLow({ '2027-02-12': '餐 caan1' }, '2026-12-14'),
    ).toBeUndefined();
  });

  it('should warn when fewer than 60 days remain or when expired', () => {
    expect(
      getJyutdleRunningLow({ '2026-12-20': '餐 caan1' }, '2026-12-14'),
    ).toContain('6 more days');
    expect(
      getJyutdleRunningLow({ '2026-12-10': '餐 caan1' }, '2026-12-14'),
    ).toContain('ran out of puzzles');
  });
});

describe('refreshJyutdleSchedule and main', () => {
  const makeShownAndReadings = (count: number) => {
    const shownCharacters: ShownCharacters = {};
    const readings: AcceptedReadings = {};
    const initials = ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k'];
    const finals = ['aa', 'ai', 'au', 'am', 'an', 'ang', 'ei', 'ou'];
    let i = 0;
    for (const initial of initials) {
      for (const final of finals) {
        for (let tone = 1; tone <= 6; tone++) {
          if (i >= count) break;
          const syllable = `${initial}${final}${tone}`;
          const character = String.fromCodePoint(0x4e00 + i);
          shownCharacters[syllable] = character;
          readings[character] = [syllable];
          i++;
        }
      }
    }
    return { shownCharacters, readings };
  };

  it('should preserve a valid target for today and schedule a full year', () => {
    const { shownCharacters, readings } = makeShownAndReadings(400);
    const todayChar = Object.values(shownCharacters)[0]!;
    const todaySyl = Object.keys(shownCharacters)[0]!;
    const existing: JyutdleSchedule = {
      '2026-12-14': `${todayChar} ${todaySyl}`,
    };

    const refreshed = refreshJyutdleSchedule(
      existing,
      createTestLookup(readings, shownCharacters),
      () => 0,
      '2026-12-14',
    );

    expect(Object.keys(refreshed)).toHaveLength(365);
    expect(refreshed['2026-12-14']).toBe(`${todayChar} ${todaySyl}`);
    expect(new Set(Object.values(refreshed)).size).toBe(365);
  });

  it('should write a schedule file through main', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jyutdle-schedule-'));
    tempDirs.push(dir);
    const { shownCharacters, readings } = makeShownAndReadings(400);
    const syllablesPath = path.join(dir, 'syllables.json');
    const outputPath = path.join(dir, 'jyutdle-schedule.json');
    fs.writeFileSync(
      syllablesPath,
      JSON.stringify(buildSyllableDictionary(readings, shownCharacters)),
      'utf8',
    );
    vi.spyOn(console, 'log').mockImplementation(() => {});

    const exitCode = main({
      syllablesPath,
      outputPath,
      today: '2026-12-14',
      random: () => 0,
    });

    expect(exitCode).toBe(0);
    const written = JSON.parse(
      fs.readFileSync(outputPath, 'utf8'),
    ) as JyutdleSchedule;
    expect(Object.keys(written)).toHaveLength(365);
    expect(
      findJyutdleScheduleProblems(written, createTestLookup(readings)),
    ).toEqual([]);
  });
});
