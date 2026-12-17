// Which daily target Jyutdle gives each day. The schedule is checked in at
// public/api/jyutdle-schedule.json, where `pnpm update:jyutdles` writes a year
// from today, so every reader gets the same target on the same day.

import { getScheduledEntry } from '@/features/games/lib/dailySchedule';
import { isChartSyllable } from '@/features/jyutping/lib/jyutpingChart';
import type { ShownCharacters } from '@/features/jyutping/lib/syllables';
import type { JyutdleState, JyutdleTarget } from './jyutdle';

export const JYUTDLE_MIN_LENGTH = 3;
export const JYUTDLE_MAX_LENGTH = 6;

// Each day mapped to a character and its syllable, such as "餐 caan1"
export type JyutdleSchedule = Record<string, string>;

// A day's Jyutdle as the reader plays it
export type DailyJyutdle = {
  day: string; // Such as 2026-12-14
  state: JyutdleState;
};

export const formatTarget = ({ character, syllable }: JyutdleTarget) =>
  `${character} ${syllable}`;

export const parseTarget = (text: string): JyutdleTarget => {
  const [character = '', syllable = ''] = text.split(' ');
  return { character, syllable };
};

export const isEligibleJyutdleLength = (syllable: string) =>
  syllable.length >= JYUTDLE_MIN_LENGTH &&
  syllable.length <= JYUTDLE_MAX_LENGTH;

// Every common syllable of length 3–6 that 粵拼對照表 can build, with its
// shown character
export const getEligibleTargets = (
  shownCharacters: ShownCharacters,
): JyutdleTarget[] =>
  Object.entries(shownCharacters)
    .filter(
      (entry): entry is [string, string] =>
        entry[1] !== null &&
        isEligibleJyutdleLength(entry[0]) &&
        isChartSyllable(entry[0]),
    )
    .map(([syllable, character]) => ({ character, syllable }));

export const getScheduledTarget = (
  schedule: JyutdleSchedule,
  day: string,
): JyutdleTarget | undefined => {
  const entry = getScheduledEntry(schedule, day);
  return entry ? parseTarget(entry) : undefined;
};
