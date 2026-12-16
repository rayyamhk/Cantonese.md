// Today's Jyutdle board (in-progress guesses and finished outcome), kept in
// the reader's browser only. Zero-migration design: anything that cannot be
// read, or that belongs to another day or a replaced target, resets cleanly.

import { createKeptValue } from '@/lib/keptValue';
import {
  createJyutdle,
  type JyutdleDictionary,
  type JyutdleState,
  type JyutdleTarget,
  submitGuess,
} from './jyutdle';
import { formatTarget } from './jyutdleSchedule';

const kept = createKeptValue('jyutdle:daily');

type Saved = {
  day: string;
  target: string; // Such as "餐 caan1"
  guesses: string[];
  assisted?: boolean;
};

const isSaved = (value: unknown): value is Saved => {
  const { day, target, guesses, assisted } = (value ?? {}) as Partial<Saved>;
  return (
    typeof day === 'string' &&
    typeof target === 'string' &&
    Array.isArray(guesses) &&
    guesses.every((guess) => typeof guess === 'string') &&
    (assisted === undefined || typeof assisted === 'boolean')
  );
};

export const saveJyutdle = (day: string, state: JyutdleState) => {
  const payload: Saved = {
    day,
    target: formatTarget(state.target),
    guesses: state.guesses.map((guess) => guess.syllable),
    ...(state.assisted ? { assisted: true } : {}),
  };
  kept.write(JSON.stringify(payload));
};

export const clearSavedJyutdle = () => {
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
export const getSavedJyutdle = (
  day: string,
  target: JyutdleTarget,
  dictionary: JyutdleDictionary,
): JyutdleState | undefined => {
  const saved = readSaved();
  if (!saved || saved.day !== day || saved.target !== formatTarget(target)) {
    return undefined;
  }

  let state = createJyutdle(target);
  for (const guess of saved.guesses) {
    const result = submitGuess(state, guess, dictionary);
    if (!result.accepted) {
      return undefined;
    }
    state = result.state;
  }
  return saved.assisted ? { ...state, assisted: true } : state;
};
