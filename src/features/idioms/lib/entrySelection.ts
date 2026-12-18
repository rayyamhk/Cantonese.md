import { sample } from '@/lib/sample';
import type { Idiom } from './idiomSchema';

export type EntryOrder = 'newest' | 'jyutping';

type Comparator = (a: Idiom, b: Idiom) => number;

// Plain character order, so that every browser language gives the same result
const compareText = (a: string, b: string) => Number(a > b) - Number(a < b);

const compareCreatedAt: Comparator = (a, b) =>
  new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();

const comparators: Record<EntryOrder, Comparator> = {
  newest: (a, b) => compareCreatedAt(b, a),
  jyutping: (a, b) => compareText(a.termJyutping, b.termJyutping),
};

// Many entries were added at the same time, so ties are settled by file name
export const sortEntries = (entries: Idiom[], order: EntryOrder) =>
  entries.toSorted(
    (a, b) => comparators[order](a, b) || compareText(a.fileName, b.fileName),
  );

const SUGGESTION_COUNT = 4;

// The newest entries
export const getSuggestions = (entries: Idiom[]) =>
  sortEntries(entries, 'newest').slice(0, SUGGESTION_COUNT);

export const sampleSuggestions = (entries: Idiom[], random = Math.random) =>
  sample(entries, SUGGESTION_COUNT, random);
