// Gives 粵拼Wordle a new year of days from today on, checked in at
// public/api/wordle-schedule.json. A person runs it by hand, with
// `pnpm update:wordles`, and reviews the change as a commit of its own.
// Nothing else, such as the build or CI, runs it.

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import {
  countDays,
  getDay,
  isDay,
} from '@/features/jyutping/lib/dailySchedule';
import type { LadderSyllables } from '@/features/jyutping/lib/ladderMap';
import { ladderSyllables } from '@/features/jyutping/lib/ladderSyllables';
import {
  formatTarget,
  getEligibleTargets,
  getScheduledTarget,
  isEligibleWordleLength,
  parseTarget,
  WORDLE_MAX_LENGTH,
  WORDLE_MIN_LENGTH,
  type WordleSchedule,
  type WordleTarget,
} from '@/features/jyutping/lib/wordleSchedule';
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
export const pickWordleTarget = (
  schedule: WordleSchedule,
  day: string,
  eligible: WordleTarget[],
  random: () => number,
): string | undefined => {
  const usedSyllables = new Set<string>();
  const restingCharacters = new Set<string>();
  for (const [otherDay, entry] of Object.entries(schedule)) {
    const { character, syllable } = parseTarget(entry);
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
  return chosen ? formatTarget(chosen) : undefined;
};

// Checks every scheduled day against accepted readings and length rules.
export const findWordleScheduleProblems = (
  schedule: WordleSchedule,
  readings: AcceptedReadings,
) =>
  Object.entries(schedule).flatMap(([day, entry]) => {
    const name = (problem: string) => [`${day}: ${problem}`];
    if (!isDay(day)) {
      return name('not a date');
    }
    if (!/^\S+ [a-z]+[1-6]$/.test(entry)) {
      return name(`"${entry}" is not a character and its syllable`);
    }
    const { character, syllable } = parseTarget(entry);
    if (!isEligibleWordleLength(syllable)) {
      return name(
        `${syllable} has length ${syllable.length}, not ${WORDLE_MIN_LENGTH} to ${WORDLE_MAX_LENGTH}`,
      );
    }
    if (
      !Object.hasOwn(readings, character) ||
      !readings[character]!.includes(syllable)
    ) {
      return name(`${character} does not read ${syllable}`);
    }
    return [];
  });

const getTodaysTarget = (
  schedule: WordleSchedule,
  readings: AcceptedReadings,
  today: string,
): string | undefined => {
  const target = getScheduledTarget(schedule, today);
  if (!target) {
    return undefined;
  }
  const entry = formatTarget(target);
  return findWordleScheduleProblems({ [today]: entry }, readings).length === 0
    ? entry
    : undefined;
};

// A schedule for one year from today, preserving today's target if valid.
export const refreshWordleSchedule = (
  schedule: WordleSchedule,
  readings: AcceptedReadings,
  table: LadderSyllables,
  random: () => number,
  today: string,
): WordleSchedule => {
  const eligible = getEligibleTargets(table);
  return buildYearSchedule({
    schedule,
    today,
    getTodaysEntry: (current, day) => getTodaysTarget(current, readings, day),
    pickEntry: (usedAndRefreshed, day) =>
      pickWordleTarget(usedAndRefreshed, day, eligible, random),
    formatMissingError: (day) =>
      `No eligible Wordle target left for ${day} that repeats no syllable, and no character within ${REST_DAYS} days`,
  });
};

export const getWordleRunningLow = (schedule: WordleSchedule, today: string) =>
  getScheduleRunningLow(schedule, today, {
    gameName: '粵拼Wordle',
    itemNoun: 'puzzles',
    command: 'pnpm update:wordles',
  });

type Options = {
  readingsPath?: string;
  outputPath?: string;
  table?: LadderSyllables;
  today?: string;
  random?: () => number;
};

export const main = ({
  readingsPath = path.join('public', dataAddresses.acceptedReadings),
  outputPath = path.join('public', dataAddresses.wordleSchedule),
  table = ladderSyllables,
  today = getDay(Date.now()),
  random = Math.random,
}: Options = {}) =>
  runScheduleUpdate({
    readingsPath,
    outputPath,
    today,
    prepare: (readings) => readings,
    refresh: (schedule, readings) =>
      refreshWordleSchedule(schedule, readings, table, random, today),
    getTodaysEntry: (schedule, readings) =>
      getTodaysTarget(schedule, readings, today),
    formatEntry: (entry: string) => JSON.stringify(entry),
    todayReplacedWarning:
      "⚠️ Today's Wordle target no longer works, so it got another. Readers who played it start over.",
    formatSuccess: ({ outputPath: out, today: from, lastDay }) =>
      `✅ Refreshed ${out}, from today, ${from}, until ${lastDay}. Review the change, commit it, and deploy it today.`,
  });

const entryPointPath = process.argv[1];

if (entryPointPath && import.meta.url === pathToFileURL(entryPointPath).href) {
  process.exitCode = main();
}
