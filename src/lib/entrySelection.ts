import type { ContentType } from '@/configurations/registry';
import type { EntrySummary } from '@/configurations/types';

export type EntryOrder = 'newest' | 'oldest' | 'jyutping-asc' | 'jyutping-desc';

type Comparator = (a: EntrySummary, b: EntrySummary) => number;

const PAGE_SIZE = 8;

// Plain character order, so that every browser language gives the same result
const compareText = (a: string, b: string) => Number(a > b) - Number(a < b);

const compareUpdatedAt: Comparator = (a, b) =>
  new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();

const compareJyutping: Comparator = (a, b) =>
  compareText(a.termJyutping, b.termJyutping);

const comparators: Record<EntryOrder, Comparator> = {
  newest: (a, b) => compareUpdatedAt(b, a),
  oldest: compareUpdatedAt,
  'jyutping-asc': compareJyutping,
  'jyutping-desc': (a, b) => compareJyutping(b, a),
};

// Many entries share an update time, so ties are settled by file name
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
