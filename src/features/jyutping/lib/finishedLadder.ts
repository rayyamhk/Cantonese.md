// The last ladder the reader finished, done or given up, kept in their browser
// only, so that a later visit on its day shows it as it ended. It counts for
// that day alone. Anything here that cannot be read, such as what an older
// version of the game kept, counts as no ladder: the day's starts over, and
// nothing has to be carried over.

import { findChange, giveUp, type Ladder, takeStep } from './jyutpingLadder';
import { formatRung, parseRung } from './ladderSchedule';

const key = 'jyutping-ladder:finished';

type Finished = {
  day: string; // The ladder's own, such as 2026-12-11
  steps: string[]; // Each such as 交 gaau1, with the target last once done
  time: number; // How long it took, in milliseconds
  hints: number; // How many were used
};

const isFinished = (kept: unknown): kept is Finished => {
  const { day, steps, time, hints } = (kept ?? {}) as Partial<Finished>;
  return (
    typeof day === 'string' &&
    Array.isArray(steps) &&
    steps.every((step) => typeof step === 'string') &&
    typeof time === 'number' &&
    typeof hints === 'number'
  );
};

export const saveFinished = (day: string, ladder: Ladder, time: number) => {
  const finished: Finished = {
    day,
    steps: ladder.steps.map(formatRung),
    time,
    hints: ladder.hintCount,
  };
  try {
    localStorage.setItem(key, JSON.stringify(finished));
  } catch {
    // Blocked storage, which keeps nothing
  }
};

const readFinished = () => {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    return isFinished(kept) ? kept : undefined;
  } catch {
    return undefined; // Blocked storage, or not JSON
  }
};

// The day's ladder as the reader finished it, from the ladder without steps,
// and how long it took, or nothing where they have not finished it
export const getFinished = (day: string, ladder: Ladder) => {
  const finished = readFinished();
  if (finished?.day !== day) {
    return undefined;
  }
  const { steps, time, hints } = finished;

  let climbed: Ladder = { ...ladder, hintCount: hints };
  for (const step of steps.map(parseRung)) {
    const last = climbed.steps.at(-1) ?? climbed.start;
    const change = findChange(last.syllable, step.syllable);
    // The target, which is last, joins by itself with the step before it
    if (change && climbed.state === 'climbing') {
      climbed = takeStep(climbed, { ...step, change });
    }
  }
  // Fewer fit where the day's ladder has been replaced since
  return climbed.steps.length === steps.length
    ? { ladder: giveUp(climbed), time }
    : undefined;
};
