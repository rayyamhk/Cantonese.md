// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { countDays, getDay } from '@/features/games/lib/dailySchedule';
import {
  indexSyllables,
  type SyllableDictionary,
} from '@/features/jyutping/lib/syllables';
import { createLadderMap } from '@/features/jyutpingLadder/lib/ladderMap';
import type { LadderSchedule } from '@/features/jyutpingLadder/lib/ladderSchedule';
import { findScheduleProblems, getRunningLow } from '@/scripts/update-ladders';

const read = (name: string) =>
  JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'public/api', name), 'utf8'),
  ) as unknown;

// The days that `pnpm update:ladders` checked in, against the syllable
// dictionary as it is now
describe('the schedule of 粵拼Ladder', () => {
  const schedule = read('ladder-schedule.json') as LadderSchedule;
  const { readings, shownCharacters } = indexSyllables(
    read('syllables.json') as SyllableDictionary,
  );

  // To fix the days this names, run `pnpm update:ladders`.
  // See "The daily schedule" in src/features/jyutpingLadder/README.md.
  it('should give every day a ladder that still works', () => {
    const map = createLadderMap(readings, shownCharacters);

    expect(findScheduleProblems(schedule, readings, map)).toEqual([]);
  });

  it('should miss no day, and list them in order', () => {
    const days = Object.keys(schedule);

    expect(
      days.filter(
        (day, index) => index > 0 && countDays(days[index - 1]!, day) !== 1,
      ),
    ).toEqual([]);
  });

  // Only a warning: past the end, the page gives the ladders of earlier years
  it('should say when few days are left', () => {
    const warning = getRunningLow(schedule, getDay(Date.now()));
    if (warning) {
      console.warn(warning);
    }
  });
});
