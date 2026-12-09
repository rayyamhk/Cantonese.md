import type { ContentType } from '@/configurations/registry';
import type { EntrySummary } from '@/configurations/types';

export const entryOrders = [
  'newest',
  'oldest',
  'jyutping-asc',
  'jyutping-desc',
] as const;

export type EntryOrder = (typeof entryOrders)[number];

type Comparator = (a: EntrySummary, b: EntrySummary) => number;

const PAGE_SIZE = 8;

// Plain character order, so that every browser language gives the same result
const compareText = (a: string, b: string) => Number(a > b) - Number(a < b);

const compareCreatedAt: Comparator = (a, b) =>
  new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();

const compareJyutping: Comparator = (a, b) =>
  compareText(a.termJyutping, b.termJyutping);

const comparators: Record<EntryOrder, Comparator> = {
  newest: (a, b) => compareCreatedAt(b, a),
  oldest: compareCreatedAt,
  'jyutping-asc': compareJyutping,
  'jyutping-desc': (a, b) => compareJyutping(b, a),
};

// Many entries were added at the same time, so ties are settled by file name
export const sortEntries = <T extends ContentType>(
  entries: EntrySummary<T>[],
  order: EntryOrder,
) =>
  entries.toSorted(
    (a, b) => comparators[order](a, b) || compareText(a.fileName, b.fileName),
  );

export const getTotalPages = (entryCount: number) =>
  Math.ceil(entryCount / PAGE_SIZE);

export const getPage = <T extends ContentType>(
  entries: EntrySummary<T>[],
  { order, page }: { order: EntryOrder; page: number },
) =>
  sortEntries(entries, order).slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

const SUGGESTION_COUNT = 4;

// How many places after an entry its suggestions are. Growing steps let a reader or
// a crawler reach any of 241 entries from the list page in at most 8 clicks, where
// taking the next four entries would need up to 60.
const SUGGESTION_STEPS = [1, 4, 16, 64];

// The newest entries or, given the current entry, a fixed choice that differs per entry
export const getSuggestions = <T extends ContentType>(
  entries: EntrySummary<T>[],
  currentFileName?: string,
) => {
  const sorted = sortEntries(entries, 'newest');
  const currentIndex = sorted.findIndex(
    ({ fileName }) => fileName === currentFileName,
  );

  // Every other entry, starting after the current one and wrapping around
  const others = [
    ...sorted.slice(currentIndex + 1),
    ...sorted.slice(0, Math.max(currentIndex, 0)),
  ];
  const stepped =
    currentIndex === -1
      ? []
      : SUGGESTION_STEPS.flatMap((step) => others.slice(step - 1, step));

  // Too few entries for every step: fill up with the next ones
  return [...new Set([...stepped, ...others])].slice(0, SUGGESTION_COUNT);
};

export const sampleSuggestions = <T extends ContentType>(
  entries: EntrySummary<T>[],
  currentFileName?: string,
  random = Math.random,
) => {
  const pool = entries.filter(({ fileName }) => fileName !== currentFileName);
  const count = Math.min(SUGGESTION_COUNT, pool.length);

  return Array.from({ length: count }).flatMap(() =>
    pool.splice(Math.floor(random() * pool.length), 1),
  );
};
