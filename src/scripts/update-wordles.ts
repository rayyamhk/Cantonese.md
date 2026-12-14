// Gives 粵拼Wordle a new year of days from today on, checked in at
// public/api/wordle-schedule.json. A person runs it by hand, with
// `pnpm update:wordles`, and reviews the change as a commit of its own.
// Nothing else, such as the build or CI, runs it.

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import {
  addDays,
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

const REST_DAYS = 30;
const FEW_DAYS = 60;

// Sunday first, as Date.getUTCDay counts them: a balanced weekly mix across
// lengths 3–6 reflecting Cantonese syllable distribution (1×3, 3×4, 2×5, 1×6).
const WEEK_LENGTHS = [6, 3, 4, 5, 4, 5, 4] as const;

export const getPreferredLength = (day: string) =>
  WEEK_LENGTHS[new Date(day).getUTCDay()]!;

const addYear = (day: string) => {
  const sameDate = `${Number(day.slice(0, 4)) + 1}${day.slice(4)}`;
  return isDay(sameDate) ? sameDate : addDays(day, 365);
};

const listDays = (first: string, last: string) =>
  Array.from({ length: countDays(first, last) + 1 }, (_, index) =>
    addDays(first, index),
  );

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
  const used = Object.fromEntries(
    Object.entries(schedule).filter(([day]) => day < today),
  );
  const refreshed: WordleSchedule = {};
  for (const day of listDays(today, addYear(addDays(today, -1)))) {
    const entry =
      (day === today && getTodaysTarget(schedule, readings, today)) ||
      pickWordleTarget({ ...used, ...refreshed }, day, eligible, random);
    if (!entry) {
      throw new Error(
        `No eligible Wordle target left for ${day} that repeats no syllable, and no character within ${REST_DAYS} days`,
      );
    }
    refreshed[day] = entry;
  }
  return refreshed;
};

export const getWordleRunningLow = (
  schedule: WordleSchedule,
  today: string,
) => {
  const last = Object.keys(schedule).sort().at(-1) ?? today;
  const daysLeft = countDays(today, last);
  if (daysLeft >= FEW_DAYS) {
    return undefined;
  }
  const state =
    daysLeft < 0
      ? `ran out of puzzles on ${last}, and repeats those of earlier years`
      : `has puzzles for ${daysLeft} more ${daysLeft === 1 ? 'day' : 'days'}, until ${last}`;
  return `⚠️ 粵拼Wordle ${state}. Run \`pnpm update:wordles\` to schedule a year from today.`;
};

const format = (schedule: WordleSchedule) =>
  `{\n${Object.entries(schedule)
    .map(([day, entry]) => `  ${JSON.stringify(day)}: ${JSON.stringify(entry)}`)
    .join(',\n')}\n}\n`;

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
}: Options = {}) => {
  const readings = JSON.parse(
    fs.readFileSync(readingsPath, 'utf8'),
  ) as AcceptedReadings;
  const schedule = fs.existsSync(outputPath)
    ? (JSON.parse(fs.readFileSync(outputPath, 'utf8')) as WordleSchedule)
    : {};

  let refreshed: WordleSchedule;
  try {
    refreshed = refreshWordleSchedule(schedule, readings, table, random, today);
  } catch (error) {
    console.error(`❌ ${(error as Error).message}. Wrote nothing.`);
    return 1;
  }
  fs.writeFileSync(outputPath, format(refreshed), 'utf8');

  const todaysEntry = getTodaysTarget(schedule, readings, today);
  if (Object.keys(schedule).length > 0 && !todaysEntry) {
    console.log(
      "⚠️ Today's Wordle target no longer works, so it got another. Readers who played it start over.",
    );
  }
  const days = Object.keys(refreshed);
  console.log(
    `✅ Refreshed ${outputPath}, from today, ${today}, until ${days.at(-1)}. Review the change, commit it, and deploy it today.`,
  );
  return 0;
};

const entryPointPath = process.argv[1];

if (entryPointPath && import.meta.url === pathToFileURL(entryPointPath).href) {
  process.exitCode = main();
}
