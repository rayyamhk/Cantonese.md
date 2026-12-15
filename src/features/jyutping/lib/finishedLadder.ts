// The last ladder the reader finished, done or given up, kept in their browser
// only, so that a later visit on its day shows it as it ended. It counts for
// that day alone. Anything here that cannot be read, such as what an older
// version of the game kept, counts as no ladder: the day's starts over, and
// nothing has to be carried over.

import { createKeptValue } from '@/lib/keptValue';
import { giveUp, takeStep } from './jyutpingLadder';
import {
  type DailyClimb,
  type FinishedClimb,
  formatRung,
  parseRung,
} from './ladderSchedule';

const kept = createKeptValue('jyutping-ladder:finished');

// As kept, with its steps alone: they are climbed again by the rules, so how it
// ended is worked out, not kept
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

export const saveFinished = ({ day, ladder, time }: FinishedClimb) => {
  const finished: Finished = {
    day,
    steps: ladder.steps.map(formatRung),
    time,
    hints: ladder.hintCount,
  };
  kept.write(JSON.stringify(finished));
};

export const clearFinished = () => {
  kept.remove();
};

const readFinished = () => {
  try {
    const parsed: unknown = JSON.parse(kept.read() ?? 'null');
    return isFinished(parsed) ? parsed : undefined;
  } catch {
    return undefined; // Not JSON
  }
};

// The day's ladder as the reader finished it, from the ladder without steps, or
// nothing where they have not finished it
export const getFinished = ({
  day,
  ladder,
}: DailyClimb): FinishedClimb | undefined => {
  const finished = readFinished();
  if (finished?.day !== day) {
    return undefined;
  }
  const { steps, time, hints } = finished;

  // The target, which is last once done, joins by itself with the step before
  // it, so taking it changes nothing
  const climbed = steps
    .map(parseRung)
    .reduce(takeStep, { ...ladder, hintCount: hints });
  // Fewer fit where the day's ladder has been replaced since
  return climbed.steps.length === steps.length
    ? { day, ladder: giveUp(climbed), time }
    : undefined;
};
