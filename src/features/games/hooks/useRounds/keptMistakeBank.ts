// The mistake bank of a game, kept in the reader's browser only. Storage may be
// blocked or hold anything, and then the bank is empty.

import {
  emptyMistakeBank,
  recordAnswer,
  RIGHT_ANSWERS_TO_LEAVE,
  type MistakeBank,
} from '@/features/games/lib/mistakeBank';
import { createKeptValue } from '@/lib/keptValue';

const isCount = (count: unknown): count is number =>
  Number.isInteger(count) &&
  (count as number) >= 0 &&
  (count as number) < RIGHT_ANSWERS_TO_LEAVE;

const parseBank = (saved: string | null): MistakeBank => {
  try {
    const counts: unknown = JSON.parse(saved ?? '{}');
    if (typeof counts !== 'object' || !counts || Array.isArray(counts)) {
      return emptyMistakeBank;
    }
    const entries = Object.entries(counts);
    return entries.every((entry): entry is [string, number] =>
      isCount(entry[1]),
    )
      ? new Map(entries)
      : emptyMistakeBank;
  } catch {
    return emptyMistakeBank; // Not JSON
  }
};

// The key is where the game keeps its bank in the browser
export const createKeptMistakeBank = (key: string) => {
  const kept = createKeptValue(key);
  // Parsed only when what is saved changes, so that the same bank is the same
  // object
  let last = { saved: null as string | null, bank: emptyMistakeBank };

  const read = () => {
    const saved = kept.read();
    if (saved !== last.saved) {
      last = { saved, bank: parseBank(saved) };
    }
    return last.bank;
  };

  // Keeps what an answer changes, on top of what any other tab has kept
  const record = (id: string, isRight: boolean) => {
    const bank = read();
    const next = recordAnswer(bank, id, isRight);
    if (next !== bank) {
      kept.write(JSON.stringify(Object.fromEntries(next)));
    }
  };

  return { read, record, subscribe: kept.subscribe };
};
