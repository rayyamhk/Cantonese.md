// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { countDays, getDay } from '@/features/games/lib/dailySchedule';
import type { JyutdleSchedule } from '@/features/jyutdle/lib/jyutdleSchedule';
import {
  createSyllableLookup,
  type SyllableDictionary,
} from '@/features/jyutping/lib/syllables';
import {
  findJyutdleScheduleProblems,
  getJyutdleRunningLow,
} from '@/scripts/update-jyutdles';

const read = (name: string) =>
  JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'public/api', name), 'utf8'),
  ) as unknown;

describe('the schedule of Jyutdle', () => {
  const schedule = read('jyutdle-schedule.json') as JyutdleSchedule;
  const dictionary = createSyllableLookup(
    read('syllables.json') as SyllableDictionary,
  );

  it('should give every day a valid target of length 3–6', () => {
    expect(Object.keys(schedule).length).toBeGreaterThan(0);
    expect(findJyutdleScheduleProblems(schedule, dictionary)).toEqual([]);
  });

  it('should miss no day, list them in order, and repeat no syllable', () => {
    const days = Object.keys(schedule);
    expect(
      days.filter(
        (day, index) => index > 0 && countDays(days[index - 1]!, day) !== 1,
      ),
    ).toEqual([]);

    const syllables = Object.values(schedule).map(
      (entry) => entry.split(' ')[1],
    );
    expect(new Set(syllables).size).toBe(syllables.length);
  });

  it('should say when few days are left', () => {
    const warning = getJyutdleRunningLow(schedule, getDay(Date.now()));
    if (warning) {
      console.warn(warning);
    }
  });
});
