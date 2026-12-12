// How many ladders of 粵拼Ladder the reader has done on this visit, and how
// many of those in par steps without 提示. Nothing is kept once they leave.

import type { Ladder } from './jyutpingLadder';

export type LadderRecords = { done: number; fewest: number };

export const NO_RECORDS: LadderRecords = { done: 0, fewest: 0 };

// Counts a ladder that is done. 睇答案 counts for nothing.
export const countLadder = (
  records: LadderRecords,
  { state, steps, par, hasUsedHint }: Ladder,
): LadderRecords => {
  if (state !== 'done') {
    return records;
  }
  const isFewest = steps.length === par && !hasUsedHint;
  return {
    done: records.done + 1,
    fewest: records.fewest + (isFewest ? 1 : 0),
  };
};
