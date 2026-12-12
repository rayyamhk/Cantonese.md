// Which ladder 粵拼Ladder gives each day. The schedule is checked in at
// public/api/ladder-schedule.json, where `pnpm update:ladders` writes a year
// from today, so every reader gets the same ladder on the same day. A day is
// written as 2026-12-11, and begins and ends at midnight in Hong Kong.

import type { Ladder } from './jyutpingLadder';
import type { Rung } from './ladderMap';

// Each day's start and target, as a character and its syllable: 貓 maau1. The
// syllable says which reading is meant, and keeps the day as it is when the
// table of syllables shows another character for it later.
export type LadderSchedule = Record<string, [start: string, target: string]>;

// A day's ladder as the reader climbs it
export type DailyClimb = {
  day: string; // Such as 2026-12-11
  ladder: Ladder;
  time?: number; // How long it took, in milliseconds, once it is over
};

// One that is over, done or given up
export type FinishedClimb = Required<DailyClimb>;

const DAY = 24 * 60 * 60 * 1000;
// Hong Kong has no summer time
const HONG_KONG_OFFSET = 8 * 60 * 60 * 1000;

// The day in Hong Kong at a time from Date.now
export const getDay = (time: number) =>
  new Date(time + HONG_KONG_OFFSET).toISOString().slice(0, 10);

// When a day ends and the next begins
export const getDayEnd = (day: string) =>
  Date.parse(day) - HONG_KONG_OFFSET + DAY;

export const addDays = (day: string, count: number) =>
  new Date(Date.parse(day) + count * DAY).toISOString().slice(0, 10);

export const isDay = (text: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(text) &&
  !Number.isNaN(Date.parse(text)) &&
  addDays(text, 0) === text;

export const countDays = (from: string, to: string) =>
  (Date.parse(to) - Date.parse(from)) / DAY;

const getYear = (day: string) => Number(day.slice(0, 4));

// The number of the day's ladder, which is 1 each 1 January
export const getDayNumber = (day: string) =>
  countDays(`${day.slice(0, 4)}-01-01`, day) + 1;

export const formatRung = ({ character, syllable }: Rung) =>
  `${character} ${syllable}`;

export const parseRung = (text: string): Rung => {
  const [character = '', syllable = ''] = text.split(' ');
  return { character, syllable };
};

// The start and target of a day. Past the end of the schedule, where nobody
// refreshed it in time, a day takes those of the same date in the latest
// earlier year that has it. A 29 February that none has takes the first
// ladder of all, as 28 February or 1 March would show twice in a row.
export const getScheduledEnds = (
  schedule: LadderSchedule,
  day: string,
): [start: Rung, target: Rung] | undefined => {
  const first = Object.keys(schedule).sort()[0];
  if (first === undefined) {
    return undefined;
  }
  const date = day.slice(4); // Such as -12-11
  let scheduled = first;
  for (let year = getYear(day); year >= getYear(first); year--) {
    if (Object.hasOwn(schedule, `${year}${date}`)) {
      scheduled = `${year}${date}`;
      break;
    }
  }
  const [start, target] = schedule[scheduled]!;
  return [parseRung(start), parseRung(target)];
};
