// Shared tooling for yearly daily-puzzle schedule scripts (such as
// `pnpm update:ladders` and `pnpm update:jyutdles`): listing a year of days,
// warning when few days are left, preserving today's valid entry, and reading
// and writing schedule files.

import fs from 'node:fs';
import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import {
  addDays,
  countDays,
  isDay,
} from '@/features/jyutping/lib/dailySchedule';
import {
  indexSyllables,
  type ShownCharacters,
  type SyllableDictionary,
} from '@/features/jyutping/lib/syllables';

export const FEW_DAYS = 60;

// The same date a year on, or 28 February after a 29 February
export const addYear = (day: string) => {
  const sameDate = `${Number(day.slice(0, 4)) + 1}${day.slice(4)}`;
  return isDay(sameDate) ? sameDate : addDays(day, 365);
};

export const listDays = (first: string, last: string) =>
  Array.from({ length: countDays(first, last) + 1 }, (_, index) =>
    addDays(first, index),
  );

// Every day of the one-year window beginning on `today`
export const listYearOfDays = (today: string) =>
  listDays(today, addYear(addDays(today, -1)));

type RunningLowOptions = {
  gameName: string;
  itemNoun: string;
  command: string;
};

// A warning once few days are left, today not counted. `pnpm check` prints it
// rather than failing, as the page goes on without a new year.
export const getScheduleRunningLow = (
  schedule: Record<string, unknown>,
  today: string,
  { gameName, itemNoun, command }: RunningLowOptions,
) => {
  const last = Object.keys(schedule).sort().at(-1) ?? today;
  const daysLeft = countDays(today, last);
  if (daysLeft >= FEW_DAYS) {
    return undefined;
  }
  const state =
    daysLeft < 0
      ? `ran out of ${itemNoun} on ${last}, and repeats those of earlier years`
      : `has ${itemNoun} for ${daysLeft} more ${daysLeft === 1 ? 'day' : 'days'}, until ${last}`;
  return `⚠️ ${gameName} ${state}. Run \`${command}\` to schedule a year from today.`;
};

type BuildYearScheduleOptions<T> = {
  schedule: Record<string, T>;
  today: string;
  getTodaysEntry: (schedule: Record<string, T>, today: string) => T | undefined;
  pickEntry: (
    usedAndRefreshed: Record<string, T>,
    day: string,
  ) => T | undefined;
  formatMissingError: (day: string) => string;
};

// Builds a schedule for one year from today, keeping today's entry if valid.
// Days before today are dropped from the output, while still passed into
// `pickEntry` so past entries count toward uniqueness and rest rules.
export const buildYearSchedule = <T>({
  schedule,
  today,
  getTodaysEntry,
  pickEntry,
  formatMissingError,
}: BuildYearScheduleOptions<T>): Record<string, T> => {
  const used = Object.fromEntries(
    Object.entries(schedule).filter(([day]) => day < today),
  );
  const refreshed: Record<string, T> = {};
  for (const day of listYearOfDays(today)) {
    const entry =
      (day === today ? getTodaysEntry(schedule, today) : undefined) ??
      pickEntry({ ...used, ...refreshed }, day);
    if (entry === undefined) {
      throw new Error(formatMissingError(day));
    }
    refreshed[day] = entry;
  }
  return refreshed;
};

// One day to a line, so that a person can review a year in a diff
export const formatSchedule = <T>(
  schedule: Record<string, T>,
  formatEntry: (entry: T) => string,
) =>
  `{\n${Object.entries(schedule)
    .map(([day, entry]) => `  ${JSON.stringify(day)}: ${formatEntry(entry)}`)
    .join(',\n')}\n}\n`;

// Where a schedule update reads and writes, and the day it begins
type ScheduleFiles = {
  syllablesPath: string;
  outputPath: string;
  today: string;
};

// What one game says about its schedule: how to refresh it, which entry of
// today to keep, how to write an entry, and what to tell the person
type ScheduleDescription<T, Context> = {
  prepare: (
    readings: AcceptedReadings,
    shownCharacters: ShownCharacters,
  ) => Context;
  refresh: (schedule: Record<string, T>, context: Context) => Record<string, T>;
  getTodaysEntry: (
    schedule: Record<string, T>,
    context: Context,
  ) => T | undefined;
  formatEntry: (entry: T) => string;
  todayReplacedWarning: string;
  afterWrite?: (info: {
    refreshed: Record<string, T>;
    context: Context;
    todaysKept: boolean;
  }) => void;
  formatSuccess: (info: {
    outputPath: string;
    today: string;
    lastDay: string;
  }) => string;
};

export const runScheduleUpdate = <T, Context>(
  { syllablesPath, outputPath, today }: ScheduleFiles,
  {
    prepare,
    refresh,
    getTodaysEntry,
    formatEntry,
    todayReplacedWarning,
    afterWrite,
    formatSuccess,
  }: ScheduleDescription<T, Context>,
): number => {
  const { readings, shownCharacters } = indexSyllables(
    JSON.parse(fs.readFileSync(syllablesPath, 'utf8')) as SyllableDictionary,
  );
  const schedule = fs.existsSync(outputPath)
    ? (JSON.parse(fs.readFileSync(outputPath, 'utf8')) as Record<string, T>)
    : {};
  const context = prepare(readings, shownCharacters);

  let refreshed: Record<string, T>;
  try {
    refreshed = refresh(schedule, context);
  } catch (error) {
    console.error(`❌ ${(error as Error).message}. Wrote nothing.`);
    return 1;
  }
  fs.writeFileSync(outputPath, formatSchedule(refreshed, formatEntry), 'utf8');

  const todaysKept = getTodaysEntry(schedule, context) !== undefined;
  if (Object.keys(schedule).length > 0 && !todaysKept) {
    console.log(todayReplacedWarning);
  }
  afterWrite?.({ refreshed, context, todaysKept });
  const days = Object.keys(refreshed);
  console.log(
    formatSuccess({ outputPath, today, lastDay: days.at(-1) ?? today }),
  );
  return 0;
};
