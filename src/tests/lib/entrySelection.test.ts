import { describe, expect, it } from 'vitest';
import {
  getPage,
  getSuggestions,
  getTotalPages,
  sampleSuggestions,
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
      createdAt: '2026-01-02T00:00:00.000Z',
      termJyutping: 'zi6',
      searchJyutping: 'aa3',
    }),
    createSummary('c', {
      // Later than b as text, but earlier as a point in time
      createdAt: '2026-01-02T07:00:00.000+08:00',
      termJyutping: 'aa3',
      searchJyutping: 'zi6',
    }),
    createSummary('a', {
      createdAt: '2026-01-03T00:00:00.000Z',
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

  it('should ignore later updates', () => {
    const entries = [
      createSummary('old', {
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-03T00:00:00.000Z',
      }),
      createSummary('new', {
        createdAt: '2026-01-02T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      }),
    ];
    expect(getFileNames(sortEntries(entries, 'newest'))).toEqual([
      'new',
      'old',
    ]);
    expect(getFileNames(sortEntries(entries, 'oldest'))).toEqual([
      'old',
      'new',
    ]);
  });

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

describe('getSuggestions', () => {
  it('should suggest the newest four without a current entry', () => {
    const entries = createSummaries(20).toReversed();
    expect(getFileNames(getSuggestions(entries))).toEqual([
      '001',
      '002',
      '003',
      '004',
    ]);
  });

  it('should suggest the entries 1, 4, 16 and 64 places later', () => {
    const entries = createSummaries(241).toReversed();
    expect(getFileNames(getSuggestions(entries, '100'))).toEqual([
      '101',
      '104',
      '116',
      '164',
    ]);
  });

  it('should wrap around at the end', () => {
    const entries = createSummaries(241);
    expect(getFileNames(getSuggestions(entries, '241'))).toEqual([
      '001',
      '004',
      '016',
      '064',
    ]);
  });

  it('should fill up with the next entries when there are few', () => {
    expect(getFileNames(getSuggestions(createSummaries(10), '009'))).toEqual([
      '010',
      '003',
      '001',
      '002',
    ]);
  });

  it.each([
    [1, 0],
    [2, 1],
    [4, 3],
    [5, 4],
  ])('should suggest what is left of %i entries', (count, expected) => {
    const suggestions = getSuggestions(createSummaries(count), '001');
    expect(suggestions).toHaveLength(expected);
    expect(getFileNames(suggestions)).not.toContain('001');
  });

  it.each([5, 10, 64, 65, 66, 241])(
    'should suggest each of %i entries four times, never by itself',
    (count) => {
      const entries = createSummaries(count);
      const suggested = entries.flatMap(({ fileName }) => {
        const fileNames = getFileNames(getSuggestions(entries, fileName));
        expect(fileNames).not.toContain(fileName);
        expect(new Set(fileNames).size).toBe(4);
        return fileNames;
      });

      entries.forEach(({ fileName }) => {
        expect(suggested.filter((name) => name === fileName)).toHaveLength(4);
      });
    },
  );

  it('should lead to each of 241 entries within 8 clicks of the list page', () => {
    const entries = createSummaries(241);
    const reached = new Set(
      getFileNames(getPage(entries, { order: 'newest', page: 1 })),
    );

    // The first click opens an entry of the list page
    for (let click = 2; click <= 8; click++) {
      [...reached].forEach((fileName) =>
        getFileNames(getSuggestions(entries, fileName)).forEach((suggestion) =>
          reached.add(suggestion),
        ),
      );
    }

    expect(reached.size).toBe(241);
  });
});

describe('sampleSuggestions', () => {
  it('should pick four different entries, never the current one', () => {
    const entries = createSummaries(6);

    for (let i = 0; i < 100; i++) {
      const fileNames = getFileNames(sampleSuggestions(entries, '001'));
      expect(new Set(fileNames).size).toBe(4);
      expect(fileNames).not.toContain('001');
    }
  });

  it('should pick what is left when there are few entries', () => {
    const fileNames = getFileNames(
      sampleSuggestions(createSummaries(3), '001'),
    );
    expect(fileNames.toSorted()).toEqual(['002', '003']);
  });

  it('should give every selection the same chance', () => {
    const entries = createSummaries(5);
    const counts = new Map<string, number>();

    // Every combination of the four picks: 5 * 4 * 3 * 2 equally likely outcomes
    for (let a = 0; a < 5; a++)
      for (let b = 0; b < 4; b++)
        for (let c = 0; c < 3; c++)
          for (let d = 0; d < 2; d++) {
            const values = [a / 5, b / 4, c / 3, d / 2];
            const selection = getFileNames(
              sampleSuggestions(entries, undefined, () => values.shift() ?? 0),
            ).join();
            counts.set(selection, (counts.get(selection) ?? 0) + 1);
          }

    expect(counts.size).toBe(120);
    expect(new Set(counts.values())).toEqual(new Set([1]));
  });

  it('should leave the original list alone', () => {
    const entries = createSummaries(6);
    sampleSuggestions(entries);
    expect(entries).toHaveLength(6);
  });
});
