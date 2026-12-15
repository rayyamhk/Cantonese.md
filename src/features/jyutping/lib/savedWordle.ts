// Today's 粵拼Wordle board (in-progress guesses and finished outcome), kept in
// the reader's browser only. Zero-migration design: anything that cannot be
// read, or that belongs to another day or a replaced target, resets cleanly.

import { createKeptValue } from '@/lib/keptValue';
import {
  createWordle,
  submitGuess,
  type WordleDictionary,
  type WordleState,
} from './jyutpingWordle';
import { formatTarget, type WordleTarget } from './wordleSchedule';

const kept = createKeptValue('jyutping-wordle:daily');

type Saved = {
  day: string;
  target: string; // Such as "餐 caan1"
  guesses: string[];
};

const isSaved = (value: unknown): value is Saved => {
  const { day, target, guesses } = (value ?? {}) as Partial<Saved>;
  return (
    typeof day === 'string' &&
    typeof target === 'string' &&
    Array.isArray(guesses) &&
    guesses.every((guess) => typeof guess === 'string')
  );
};

export const saveWordle = (day: string, state: WordleState) => {
  const payload: Saved = {
    day,
    target: formatTarget(state.target),
    guesses: state.guesses.map((guess) => guess.syllable),
  };
  kept.write(JSON.stringify(payload));
};

export const clearSavedWordle = () => {
  kept.remove();
};

const readSaved = () => {
  try {
    const parsed: unknown = JSON.parse(kept.read() ?? 'null');
    return isSaved(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
};

// Replays today's saved guesses through the rules, or returns undefined if none
// match today's day and target.
export const getSavedWordle = (
  day: string,
  target: WordleTarget,
  dictionary: WordleDictionary,
): WordleState | undefined => {
  const saved = readSaved();
  if (!saved || saved.day !== day || saved.target !== formatTarget(target)) {
    return undefined;
  }

  let state = createWordle(target);
  for (const guess of saved.guesses) {
    const result = submitGuess(state, guess, dictionary);
    if (!result.accepted) {
      return undefined;
    }
    state = result.state;
  }
  return state;
};
