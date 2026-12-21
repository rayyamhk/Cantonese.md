// Gives Jyutdle a new year of days from today on, checked in at
// public/api/jyutdle-schedule.json. A person runs it by hand, with
// `pnpm update:jyutdles`, and reviews the change as a commit of its own.
// Nothing else, such as the build or CI, runs it.

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { countDays, getDay, isDay } from '@/features/games/lib/dailySchedule';
import {
  getEligibleTargets,
  getScheduledTarget,
  isEligibleJyutdleLength,
  JYUTDLE_MAX_LENGTH,
  JYUTDLE_MIN_LENGTH,
  type JyutdleSchedule,
} from '@/features/jyutdle/lib/jyutdleSchedule';
import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import {
  type CharacterSyllable,
  formatCharacterSyllable,
  isCharacterSyllable,
  parseCharacterSyllable,
} from '@/features/jyutping/lib/characterSyllable';
import { isChartSyllable } from '@/features/jyutping/lib/jyutpingChart';
import type { ShownCharacters } from '@/features/jyutping/lib/syllables';
import { dataAddresses } from '@/lib/addresses';
import {
  buildYearSchedule,
  getScheduleRunningLow,
  runScheduleUpdate,
} from './dailyScheduleScript';

const REST_DAYS = 30;

// Sunday first, as Date.getUTCDay counts them: a balanced weekly mix across
// lengths 3–6 reflecting Cantonese syllable distribution (1×3, 3×4, 2×5, 1×6).
const WEEK_LENGTHS = [6, 3, 4, 5, 4, 5, 4] as const;

export const getPreferredLength = (day: string) =>
  WEEK_LENGTHS[new Date(day).getUTCDay()]!;

// Picks one unused target for a day, preferring that weekday's length and
// resting any recently used character. Falls back to any other eligible length
// if the preferred length has no candidates left.
export const pickJyutdleTarget = (
  schedule: JyutdleSchedule,
  day: string,
  eligible: CharacterSyllable[],
  random: () => number,
): string | undefined => {
  const usedSyllables = new Set<string>();
  const restingCharacters = new Set<string>();
  for (const [otherDay, entry] of Object.entries(schedule)) {
    const { character, syllable } = parseCharacterSyllable(entry);
    usedSyllables.add(syllable);
    if (Math.abs(countDays(otherDay, day)) <= REST_DAYS) {
      restingCharacters.add(character);
    }
  }

  const available = eligible.filter(
    ({ character, syllable }) =>
      !usedSyllables.has(syllable) && !restingCharacters.has(character),
  );
  if (available.length === 0) {
    return undefined;
  }

  const preferred = getPreferredLength(day);
  const byPreferredLength = available.filter(
    ({ syllable }) => syllable.length === preferred,
  );
  const pool = byPreferredLength.length > 0 ? byPreferredLength : available;
  const index = Math.floor(random() * pool.length);
  const chosen = pool[index];
  return chosen ? formatCharacterSyllable(chosen) : undefined;
};

// Checks every scheduled day against accepted readings and length rules, and
// that no syllable comes twice, as a day past the end takes an earlier year's.
export const findJyutdleScheduleProblems = (
  schedule: JyutdleSchedule,
  readings: AcceptedReadings,
) => {
  const dayOfSyllable = new Map<string, string>();
  return Object.entries(schedule).flatMap(([day, entry]) => {
    const name = (problem: string) => [`${day}: ${problem}`];
    if (!isDay(day)) {
      return name('not a date');
    }
    if (!isCharacterSyllable(entry)) {
      return name(`"${entry}" is not a character and its syllable`);
    }
    const { character, syllable } = parseCharacterSyllable(entry);
    if (!isEligibleJyutdleLength(syllable)) {
      return name(
        `${syllable} has length ${syllable.length}, not ${JYUTDLE_MIN_LENGTH} to ${JYUTDLE_MAX_LENGTH}`,
      );
    }
    if (
      !Object.hasOwn(readings, character) ||
      !readings[character]!.includes(syllable)
    ) {
      return name(`${character} does not read ${syllable}`);
    }
    if (!isChartSyllable(syllable)) {
      return name(`${syllable} cannot be formed from 粵拼對照表`);
    }
    const firstDay = dayOfSyllable.get(syllable);
    if (firstDay !== undefined) {
      return name(`${syllable} repeats the target of ${firstDay}`);
    }
    dayOfSyllable.set(syllable, day);
    return [];
  });
};

const getTodaysTarget = (
  schedule: JyutdleSchedule,
  readings: AcceptedReadings,
  today: string,
): string | undefined => {
  const target = getScheduledTarget(schedule, today);
  if (!target) {
    return undefined;
  }
  const entry = formatCharacterSyllable(target);
  return findJyutdleScheduleProblems({ [today]: entry }, readings).length === 0
    ? entry
    : undefined;
};

// A schedule for one year from today, preserving today's target if valid.
export const refreshJyutdleSchedule = (
  schedule: JyutdleSchedule,
  readings: AcceptedReadings,
  shownCharacters: ShownCharacters,
  random: () => number,
  today: string,
): JyutdleSchedule => {
  const eligible = getEligibleTargets(shownCharacters);
  return buildYearSchedule({
    schedule,
    today,
    getTodaysEntry: (current, day) => getTodaysTarget(current, readings, day),
    pickEntry: (usedAndRefreshed, day) =>
      pickJyutdleTarget(usedAndRefreshed, day, eligible, random),
    formatMissingError: (day) =>
      `No eligible Jyutdle target left for ${day} that repeats no syllable, and no character within ${REST_DAYS} days`,
  });
};

export const getJyutdleRunningLow = (
  schedule: JyutdleSchedule,
  today: string,
) =>
  getScheduleRunningLow(schedule, today, {
    gameName: 'Jyutdle',
    itemNoun: 'puzzles',
    command: 'pnpm update:jyutdles',
  });

type Options = {
  syllablesPath?: string;
  outputPath?: string;
  today?: string;
  random?: () => number;
};

export const main = ({
  syllablesPath = path.join('public', dataAddresses.syllables),
  outputPath = path.join('public', dataAddresses.jyutdleSchedule),
  today = getDay(Date.now()),
  random = Math.random,
}: Options = {}) =>
  runScheduleUpdate(
    { syllablesPath, outputPath, today },
    {
      prepare: (readings, shownCharacters) => ({ readings, shownCharacters }),
      refresh: (schedule, { readings, shownCharacters }) =>
        refreshJyutdleSchedule(
          schedule,
          readings,
          shownCharacters,
          random,
          today,
        ),
      getTodaysEntry: (schedule, { readings }) =>
        getTodaysTarget(schedule, readings, today),
      formatEntry: (entry: string) => JSON.stringify(entry),
      todayReplacedWarning:
        "⚠️ Today's Jyutdle target no longer works, so it got another. Readers who played it start over.",
      formatSuccess: ({ outputPath: out, today: from, lastDay }) =>
        `✅ Refreshed ${out}, from today, ${from}, until ${lastDay}. Review the change, commit it, and deploy it today.`,
    },
  );

const entryPointPath = process.argv[1];

if (entryPointPath && import.meta.url === pathToFileURL(entryPointPath).href) {
  process.exitCode = main();
}
