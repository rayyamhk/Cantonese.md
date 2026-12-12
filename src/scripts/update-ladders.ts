// Adds a year to the days of 粵拼Ladder, checked in at
// public/api/ladder-schedule.json. A person runs it by hand, with
// `pnpm update:ladders`, and reviews the change as a commit of its own.
// Nothing else, such as the build or CI, runs it.
//
// It never changes a day that has a ladder. Where days are missing between the
// first and the last, such as ones a person deleted because their ladders
// stopped working, it fills those and adds nothing after them.

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import {
  createLadderMap,
  DIFFICULTIES,
  type Difficulty,
  findPar,
  type LadderMap,
  type LadderSyllables,
  pickLadder,
  type Rung,
} from '@/features/jyutping/lib/jyutpingLadder';
import {
  addDays,
  countDays,
  getDay,
  type LadderSchedule,
  parseRung,
} from '@/features/jyutping/lib/ladderSchedule';
import { ladderSyllables } from '@/features/jyutping/lib/ladderSyllables';
import { dataAddresses } from '@/lib/addresses';

// A character that starts or ends a ladder rests for this many days
const REST_DAYS = 30;
const FEW_DAYS = 60;

// Sunday first, as Date counts them: ladders get longer through the week. Few
// pairs are 5 steps apart, 116 when the schedule began, so only Sunday asks
// for one, and they last about a year and a half.
const WEEK: Difficulty[] = [5, 3, 3, 4, 4, 4, 4];

export const getDifficulty = (day: string) => WEEK[new Date(day).getUTCDay()]!;

const formatRung = ({ character, syllable }: Rung) =>
  `${character} ${syllable}`;

// The same for a pair and its reverse, whatever characters show it
const getPair = (start: Rung, target: Rung) =>
  [start.syllable, target.syllable].sort().join();

// A start and target for a day, or nothing where the rules leave none: no pair
// comes twice in the schedule, either way round, and no character that starts
// or ends a ladder does so again within 30 days. Where no ladder of the day's
// steps is left, it takes a shorter one.
export const pickEnds = (
  schedule: LadderSchedule,
  day: string,
  map: LadderMap,
  random: () => number,
): LadderSchedule[string] | undefined => {
  const pairs = new Set<string>();
  const resting = new Set<string>();
  for (const [other, ends] of Object.entries(schedule)) {
    const [start, target] = [parseRung(ends[0]), parseRung(ends[1])];
    pairs.add(getPair(start, target));
    if (Math.abs(countDays(other, day)) <= REST_DAYS) {
      resting.add(start.character).add(target.character);
    }
  }

  const isAllowed = (start: Rung, target: Rung) =>
    !resting.has(start.character) &&
    !resting.has(target.character) &&
    !pairs.has(getPair(start, target));

  const longest = getDifficulty(day);
  for (const difficulty of DIFFICULTIES.toReversed()) {
    const ladder =
      difficulty <= longest && pickLadder(map, difficulty, random, isAllowed);
    if (ladder) {
      return [formatRung(ladder.start), formatRung(ladder.target)];
    }
  }
  return undefined;
};

// The same date a year on, or 28 February after a 29 February
const addYear = (day: string) => {
  const sameDate = `${Number(day.slice(0, 4)) + 1}${day.slice(4)}`;
  return isDay(sameDate) ? sameDate : addDays(day, 365);
};

const isDay = (text: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(text) &&
  !Number.isNaN(Date.parse(text)) &&
  addDays(text, 0) === text;

const listDays = (first: string, last: string) =>
  Array.from({ length: countDays(first, last) + 1 }, (_, index) =>
    addDays(first, index),
  );

// The schedule with its missing days filled or, where none is missing, with
// one more year. An empty one gets a year from today.
export const extendSchedule = (
  schedule: LadderSchedule,
  map: LadderMap,
  random: () => number,
  today: string,
): LadderSchedule => {
  const days = Object.keys(schedule).sort();
  const last = days.at(-1) ?? addDays(today, -1);
  const missing = listDays(days[0] ?? today, last).filter(
    (day) => !Object.hasOwn(schedule, day),
  );
  const added =
    missing.length > 0 ? missing : listDays(addDays(last, 1), addYear(last));

  const extended = { ...schedule };
  for (const day of added) {
    const ends = pickEnds(extended, day, map, random);
    if (!ends) {
      throw new Error(
        `No ladder left for ${day} that repeats no pair, and no character within ${REST_DAYS} days`,
      );
    }
    extended[day] = ends;
  }
  return Object.fromEntries(
    Object.entries(extended).sort(([a], [b]) => (a < b ? -1 : 1)),
  );
};

// What is wrong with each day's ladder, if anything, by today's readings and
// table of syllables. Days gone by count too, as a day past the end takes
// theirs.
export const findScheduleProblems = (
  schedule: LadderSchedule,
  readings: AcceptedReadings,
  map: LadderMap,
) =>
  Object.entries(schedule).flatMap(([day, ends]) => {
    const name = (problem: string) => [`${day}: ${problem}`];
    if (!isDay(day)) {
      return name('not a date');
    }
    const malformed = ends.find((end) => !/^\S+ [a-z]+[1-6]$/.test(end));
    if (malformed !== undefined) {
      return name(`"${malformed}" is not a character and its syllable`);
    }
    const [start, target] = [parseRung(ends[0]), parseRung(ends[1])];
    const misread = [start, target].find(
      ({ character, syllable }) =>
        !Object.hasOwn(readings, character) ||
        !readings[character]!.includes(syllable),
    );
    if (misread) {
      return name(`${misread.character} does not read ${misread.syllable}`);
    }
    const par = findPar(map, start.syllable, target.syllable);
    if (par === undefined) {
      return name(
        `no shortest route from ${start.syllable} to ${target.syllable} goes through common syllables only`,
      );
    }
    if (!DIFFICULTIES.some((difficulty) => difficulty === par)) {
      return name(
        `${start.syllable} to ${target.syllable} takes ${par} steps, not ${DIFFICULTIES[0]} to ${DIFFICULTIES.at(-1)}`,
      );
    }
    return [];
  });

// A warning once few days are left, today not counted. `pnpm check` prints it
// rather than failing, as the page goes on without a new year.
export const getRunningLow = (schedule: LadderSchedule, today: string) => {
  const last = Object.keys(schedule).sort().at(-1) ?? today;
  const daysLeft = countDays(today, last);
  if (daysLeft >= FEW_DAYS) {
    return undefined;
  }
  const state =
    daysLeft < 0
      ? `ran out of ladders on ${last}, and repeats those of earlier years`
      : `has ladders for ${daysLeft} more ${daysLeft === 1 ? 'day' : 'days'}, until ${last}`;
  return `⚠️ 粵拼Ladder ${state}. Run \`pnpm update:ladders\` to add a year.`;
};

// One day to a line, so that a person can delete one and review a year
const format = (schedule: LadderSchedule) =>
  `{\n${Object.entries(schedule)
    .map(
      ([day, [start, target]]) =>
        `  ${JSON.stringify(day)}: [${JSON.stringify(start)}, ${JSON.stringify(target)}]`,
    )
    .join(',\n')}\n}\n`;

type Options = {
  readingsPath?: string;
  outputPath?: string;
  table?: LadderSyllables;
  today?: string; // Where a new schedule begins
  random?: () => number;
};

export const main = ({
  readingsPath = path.join('public', dataAddresses.acceptedReadings),
  outputPath = path.join('public', dataAddresses.ladderSchedule),
  table = ladderSyllables,
  today = getDay(Date.now()),
  random = Math.random,
}: Options = {}) => {
  const readings = JSON.parse(
    fs.readFileSync(readingsPath, 'utf8'),
  ) as AcceptedReadings;
  const schedule = fs.existsSync(outputPath)
    ? (JSON.parse(fs.readFileSync(outputPath, 'utf8')) as LadderSchedule)
    : {};
  const map = createLadderMap(readings, table);

  const problems = findScheduleProblems(schedule, readings, map);
  if (problems.length > 0) {
    console.error(
      `❌ Delete the lines of these days from ${outputPath}, then run this again to fill them:\n${problems.map((problem) => `   ${problem}`).join('\n')}`,
    );
    return 1;
  }

  let extended: LadderSchedule;
  try {
    extended = extendSchedule(schedule, map, random, today);
  } catch (error) {
    console.error(`❌ ${(error as Error).message}. Wrote nothing.`);
    return 1;
  }

  fs.writeFileSync(outputPath, format(extended), 'utf8');
  const days = Object.keys(extended);
  const count = days.length - Object.keys(schedule).length;
  const shorter = days.filter((day) => {
    const [start, target] = extended[day]!.map(parseRung);
    return (
      !Object.hasOwn(schedule, day) &&
      findPar(map, start!.syllable, target!.syllable)! < getDifficulty(day)
    );
  });
  if (shorter.length > 0) {
    console.log(
      `⚠️ No ladder as long as their weekday asks for was left for these days, which got a shorter one: ${shorter.join(', ')}`,
    );
  }
  console.log(
    `✅ Added ${count} ${count === 1 ? 'day' : 'days'} to ${outputPath}, which now runs until ${days.at(-1)}. Review the change, then commit it.`,
  );
  return 0;
};

const entryPointPath = process.argv[1];

if (entryPointPath && import.meta.url === pathToFileURL(entryPointPath).href) {
  process.exitCode = main();
}
