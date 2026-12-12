// How many ladders of 粵拼Ladder the reader has done, and how many of those in
// par steps without 提示, kept in their browser only. Storage may be blocked
// or hold anything, and then there are none.

import type { Ladder } from './jyutpingLadder';

export type LadderRecords = { done: number; fewest: number };

const KEY = 'jyutping-ladder-records';
const CHANGE = 'ladderrecordschange'; // A save in this tab
const NONE: LadderRecords = { done: 0, fewest: 0 };

const isCount = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) >= 0;

const parseRecords = (saved: string | null): LadderRecords => {
  try {
    const { done, fewest } = JSON.parse(saved ?? '') as Record<string, unknown>;
    return isCount(done) && isCount(fewest) && fewest <= done
      ? { done, fewest }
      : NONE;
  } catch {
    return NONE; // Not JSON, or null
  }
};

const readSaved = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // Blocked storage
  }
};

// The same counts until they change, as React's external stores need
let last: { saved: string | null; records: LadderRecords } | undefined;

export const readRecords = () => {
  const saved = readSaved();
  if (!last || last.saved !== saved) {
    last = { saved, records: parseRecords(saved) };
  }
  return last.records;
};

// Counts a ladder that is done. 睇答案 counts for nothing.
export const recordLadder = ({ state, steps, par, hasUsedHint }: Ladder) => {
  if (state !== 'done') {
    return;
  }
  const { done, fewest } = readRecords();
  const isFewest = steps.length === par && !hasUsedHint;
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({ done: done + 1, fewest: fewest + (isFewest ? 1 : 0) }),
    );
  } catch {
    return; // Blocked storage, so nothing is counted
  }
  dispatchEvent(new Event(CHANGE));
};

export const subscribeToRecords = (onChange: () => void) => {
  // Another tab of the site saved them
  const onSave = (event: StorageEvent) => {
    if (event.key === KEY) {
      onChange();
    }
  };
  addEventListener(CHANGE, onChange);
  addEventListener('storage', onSave);
  return () => {
    removeEventListener(CHANGE, onChange);
    removeEventListener('storage', onSave);
  };
};
