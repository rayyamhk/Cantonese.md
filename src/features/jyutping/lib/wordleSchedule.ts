// Which daily target 粵拼Wordle gives each day. The schedule is checked in at
// public/api/wordle-schedule.json, where `pnpm update:wordles` writes a year
// from today, so every reader gets the same target on the same day.

import { getScheduledEntry } from './dailySchedule';
import type { ShownCharacters } from './syllables';

export const WORDLE_MIN_LENGTH = 3;
export const WORDLE_MAX_LENGTH = 6;

export type WordleTarget = {
  character: string;
  syllable: string;
};

// Each day mapped to a character and its syllable, such as "餐 caan1"
export type WordleSchedule = Record<string, string>;

export const formatTarget = ({ character, syllable }: WordleTarget) =>
  `${character} ${syllable}`;

export const parseTarget = (text: string): WordleTarget => {
  const [character = '', syllable = ''] = text.split(' ');
  return { character, syllable };
};

export const isEligibleWordleLength = (syllable: string) =>
  syllable.length >= WORDLE_MIN_LENGTH && syllable.length <= WORDLE_MAX_LENGTH;

// Every common syllable of length 3–6 with its shown character
export const getEligibleTargets = (
  shownCharacters: ShownCharacters,
): WordleTarget[] =>
  Object.entries(shownCharacters)
    .filter(
      (entry): entry is [string, string] =>
        entry[1] !== null && isEligibleWordleLength(entry[0]),
    )
    .map(([syllable, character]) => ({ character, syllable }));

export const getScheduledTarget = (
  schedule: WordleSchedule,
  day: string,
): WordleTarget | undefined => {
  const entry = getScheduledEntry(schedule, day);
  return entry ? parseTarget(entry) : undefined;
};
