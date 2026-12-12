// How many steps the reader wants a ladder of 粵拼Ladder to take, kept in their
// browser only. Storage may be blocked or hold anything, and then it is 3.

import { type Difficulty, DIFFICULTIES } from './jyutpingLadder';

const KEY = 'jyutping-ladder-difficulty';
const DEFAULT: Difficulty = 3;

const isDifficulty = (saved: string | null): saved is `${Difficulty}` =>
  DIFFICULTIES.some((difficulty) => String(difficulty) === saved);

export const readDifficulty = (): Difficulty => {
  try {
    const saved = localStorage.getItem(KEY);
    return isDifficulty(saved) ? (Number(saved) as Difficulty) : DEFAULT;
  } catch {
    return DEFAULT; // Blocked storage
  }
};

export const saveDifficulty = (difficulty: Difficulty) => {
  try {
    localStorage.setItem(KEY, String(difficulty));
  } catch {
    // Blocked storage: the choice lasts until the page is left
  }
};
