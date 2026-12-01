import { describe, expect, it } from 'vitest';
import {
  getPage,
  getTotalPages,
  sortEntries,
  type EntryOrder,
} from '@/lib/entrySelection';
import type { EntrySummary } from '@/configurations/types';
import { createSummaries, createSummary } from '../mocks/summaries';

const getFileNames = (summaries: EntrySummary[]) =>
  summaries.map(({ fileName }) => fileName);

describe('sortEntries', () => {
  const entries = [
    createSummary('b', {
      updatedAt: '2026-01-02T00:00:00.000Z',
      termJyutping: 'zi6',
      searchJyutping: 'aa3',
    }),
    createSummary('c', {
      // Later than b as text, but earlier as a point in time
      updatedAt: '2026-01-02T07:00:00.000+08:00',
      termJyutping: 'aa3',
      searchJyutping: 'zi6',
    }),
    createSummary('a', {
      updatedAt: '2026-01-03T00:00:00.000Z',
      termJyutping: 'mou5',
      searchJyutping: 'mou5',
    }),
  ];

  it.each<[EntryOrder, string[]]>([
    ['newest', ['a', 'b', 'c']],
    ['oldest', ['c', 'b', 'a']],
    ['jyutping-asc', ['c', 'a', 'b']],
    ['jyutping-desc', ['b', 'a', 'c']],
  ])('should sort by "%s"', (order, expected) => {
    expect(getFileNames(sortEntries(entries, order))).toEqual(expected);
  });

  it.each<EntryOrder>(['newest', 'oldest', 'jyutping-asc', 'jyutping-desc'])(
    'should settle ties in "%s" by file name',
    (order) => {
      const tied = ['b', 'c', 'a'].map((fileName) => createSummary(fileName));
      expect(getFileNames(sortEntries(tied, order))).toEqual(['a', 'b', 'c']);
    },
  );

  it('should sort Jyutping by plain character order', () => {
    // A language-aware comparison puts "a" before "B"
    const entries = [
      createSummary('1', { termJyutping: 'B' }),
      createSummary('2', { termJyutping: 'a' }),
    ];
    expect(getFileNames(sortEntries(entries, 'jyutping-asc'))).toEqual([
      '1',
      '2',
    ]);
  });

  it('should leave the original list alone', () => {
    const original = [...entries];
    sortEntries(entries, 'newest');
    expect(entries).toEqual(original);
  });
});

describe('getPage', () => {
  it('should return 8 sorted entries per page', () => {
    const entries = createSummaries(20).toReversed();

    expect(
      getFileNames(getPage(entries, { order: 'newest', page: 1 })),
    ).toEqual(['001', '002', '003', '004', '005', '006', '007', '008']);
    expect(
      getFileNames(getPage(entries, { order: 'newest', page: 3 })),
    ).toEqual(['017', '018', '019', '020']);
  });
});

describe('getTotalPages', () => {
  it.each([
    [0, 0],
    [1, 1],
    [8, 1],
    [9, 2],
    [241, 31],
  ])('should split %i entries into %i pages', (entryCount, totalPages) => {
    expect(getTotalPages(entryCount)).toBe(totalPages);
  });
});
