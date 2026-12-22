// Gives 粵拼Ladder a new year of days from today on, checked in at
// public/api/ladder-schedule.json. A person runs it by hand, with
// `pnpm update:ladders`, and reviews the change as a commit of its own.
// Nothing else, such as the build or CI, runs it.
//
// It replaces the whole schedule but for today's ladder, which readers may be
// climbing. So the same command adds days before the old ones run out, brings
// in a change to the syllable dictionary or the rules here, and replaces
// ladders that stopped working.

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { countDays, getDay, isDay } from '@/features/games/lib/dailySchedule';
import {
  type CharacterSyllable,
  formatCharacterSyllable,
  isCharacterSyllable,
  parseCharacterSyllable,
} from '@/features/jyutping/lib/characterSyllable';
import {
  createSyllableLookup,
  type SyllableLookup,
} from '@/features/jyutping/lib/syllables';
import {
  createLadderMap,
  findPar,
  type LadderMap,
} from '@/features/jyutpingLadder/lib/ladderMap';
import {
  DIFFICULTIES,
  type Difficulty,
  pickLadder,
} from '@/features/jyutpingLadder/lib/ladderPicking';
import {
  getScheduledEnds,
  type LadderSchedule,
} from '@/features/jyutpingLadder/lib/ladderSchedule';
import { dataAddresses } from '@/lib/addresses';
import {
  buildYearSchedule,
  getScheduleRunningLow,
  runScheduleUpdate,
} from './dailyScheduleScript';

// A character that starts or ends a ladder rests for this many days
const REST_DAYS = 30;

// Sunday first, as Date counts them: ladders get longer through the week. Few
// pairs are 5 steps apart, 116 when the schedule began, so only Sunday asks
// for one.
const WEEK: Difficulty[] = [5, 3, 3, 4, 4, 4, 4];

export const getDifficulty = (day: string) => WEEK[new Date(day).getUTCDay()]!;

// The same for a pair and its reverse, whatever characters show it
const getPair = (start: CharacterSyllable, target: CharacterSyllable) =>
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
    const [start, target] = [
      parseCharacterSyllable(ends[0]),
      parseCharacterSyllable(ends[1]),
    ];
    pairs.add(getPair(start, target));
    if (Math.abs(countDays(other, day)) <= REST_DAYS) {
      resting.add(start.character).add(target.character);
    }
  }

  const isAllowed = (start: CharacterSyllable, target: CharacterSyllable) =>
    !resting.has(start.character) &&
    !resting.has(target.character) &&
    !pairs.has(getPair(start, target));

  const longest = getDifficulty(day);
  for (const difficulty of DIFFICULTIES.toReversed()) {
    const ladder =
      difficulty <= longest && pickLadder(map, difficulty, random, isAllowed);
    if (ladder) {
      return [
        formatCharacterSyllable(ladder.start),
        formatCharacterSyllable(ladder.target),
      ];
    }
  }
  return undefined;
};

// What is wrong with each day's ladder, if anything, by today's syllable
// dictionary. Days gone by count too, as a day past the end takes theirs.
export const findScheduleProblems = (
  schedule: LadderSchedule,
  dictionary: SyllableLookup,
  map: LadderMap,
) =>
  Object.entries(schedule).flatMap(([day, ends]) => {
    const name = (problem: string) => [`${day}: ${problem}`];
    if (!isDay(day)) {
      return name('not a date');
    }
    const malformed = ends.find((end) => !isCharacterSyllable(end));
    if (malformed !== undefined) {
      return name(`"${malformed}" is not a character and its syllable`);
    }
    const [start, target] = [
      parseCharacterSyllable(ends[0]),
      parseCharacterSyllable(ends[1]),
    ];
    const misread = [start, target].find(
      ({ character, syllable }) =>
        !dictionary.readsSyllable(character, syllable),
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

// The ends of the ladder that the page gives today, if it still works
const getTodaysEnds = (
  schedule: LadderSchedule,
  dictionary: SyllableLookup,
  map: LadderMap,
  today: string,
): LadderSchedule[string] | undefined => {
  const rungs = getScheduledEnds(schedule, today);
  if (!rungs) {
    return undefined;
  }
  const ends: LadderSchedule[string] = [
    formatCharacterSyllable(rungs[0]),
    formatCharacterSyllable(rungs[1]),
  ];
  return findScheduleProblems({ [today]: ends }, dictionary, map).length === 0
    ? ends
    : undefined;
};

// A schedule for one year from today, which keeps only today's ladder. The days
// gone by are left out, but their pairs and characters still count as used.
export const refreshSchedule = (
  schedule: LadderSchedule,
  dictionary: SyllableLookup,
  map: LadderMap,
  random: () => number,
  today: string,
): LadderSchedule =>
  buildYearSchedule({
    schedule,
    today,
    getTodaysEntry: (current, day) =>
      getTodaysEnds(current, dictionary, map, day),
    pickEntry: (usedAndRefreshed, day) =>
      pickEnds(usedAndRefreshed, day, map, random),
    formatMissingError: (day) =>
      `No ladder left for ${day} that repeats no pair, and no character within ${REST_DAYS} days`,
  });

// A warning once few days are left, today not counted. `pnpm check` prints it
// rather than failing, as the page goes on without a new year.
export const getRunningLow = (schedule: LadderSchedule, today: string) =>
  getScheduleRunningLow(schedule, today, {
    gameName: '粵拼Ladder',
    itemNoun: 'ladders',
    command: 'pnpm update:ladders',
  });

const formatEnds = ([start, target]: LadderSchedule[string]) =>
  `[${JSON.stringify(start)}, ${JSON.stringify(target)}]`;

type Options = {
  syllablesPath?: string;
  outputPath?: string;
  today?: string; // Where the schedule begins
  random?: () => number;
};

export const main = ({
  syllablesPath = path.join('public', dataAddresses.syllables),
  outputPath = path.join('public', dataAddresses.ladderSchedule),
  today = getDay(Date.now()),
  random = Math.random,
}: Options = {}) =>
  runScheduleUpdate(
    { syllablesPath, outputPath, today },
    {
      prepare: (syllables) => {
        const dictionary = createSyllableLookup(syllables);
        return { dictionary, map: createLadderMap(dictionary) };
      },
      refresh: (schedule, { dictionary, map }) =>
        refreshSchedule(schedule, dictionary, map, random, today),
      getTodaysEntry: (schedule, { dictionary, map }) =>
        getTodaysEnds(schedule, dictionary, map, today),
      formatEntry: formatEnds,
      todayReplacedWarning:
        "⚠️ Today's ladder no longer works, so it got another. Readers who finished it start over.",
      afterWrite: ({ refreshed, context: { map }, todaysKept }) => {
        const shorter = Object.keys(refreshed).filter((day) => {
          const [start, target] = refreshed[day]!.map(parseCharacterSyllable);
          return (
            !(day === today && todaysKept) &&
            findPar(map, start!.syllable, target!.syllable)! <
              getDifficulty(day)
          );
        });
        if (shorter.length > 0) {
          console.log(
            `⚠️ No ladder as long as their weekday asks for was left for these days, which got a shorter one: ${shorter.join(', ')}`,
          );
        }
      },
      formatSuccess: ({ outputPath: out, today: from, lastDay }) =>
        `✅ Refreshed ${out}, from today, ${from}, until ${lastDay}. Review the change, commit it, and deploy it today. On a later day, run this again first, or that day's ladder changes partway through it.`,
    },
  );

const entryPointPath = process.argv[1];

if (entryPointPath && import.meta.url === pathToFileURL(entryPointPath).href) {
  process.exitCode = main();
}
