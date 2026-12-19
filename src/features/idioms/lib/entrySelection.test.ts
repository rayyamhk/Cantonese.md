import { describe, expect, it } from 'vitest';
import { createTestIdioms, createTestIdiom } from '@/testing/mocks/idioms';
import {
  getSuggestions,
  sampleSuggestions,
  sortEntries,
  type EntryOrder,
} from './entrySelection';
import type { Idiom } from './idiomSchema';

const getFileNames = (summaries: Idiom[]) =>
  summaries.map(({ fileName }) => fileName);

describe('sortEntries', () => {
  const entries = [
    createTestIdiom('b', {
      createdAt: '2026-01-02T00:00:00.000Z',
      termJyutping: 'zi6',
    }),
    createTestIdiom('c', {
      // Later than b as text, but earlier as a point in time
      createdAt: '2026-01-02T07:00:00.000+08:00',
      termJyutping: 'aa3',
    }),
    createTestIdiom('a', {
      createdAt: '2026-01-03T00:00:00.000Z',
      termJyutping: 'mou5',
    }),
  ];

  it.each<[EntryOrder, string[]]>([
    ['newest', ['a', 'b', 'c']],
    ['jyutping', ['c', 'a', 'b']],
  ])('should sort by "%s"', (order, expected) => {
    expect(getFileNames(sortEntries(entries, order))).toEqual(expected);
  });

  it.each<EntryOrder>(['newest', 'jyutping'])(
    'should settle ties in "%s" by file name',
    (order) => {
      const tied = ['b', 'c', 'a'].map((fileName) => createTestIdiom(fileName));
      expect(getFileNames(sortEntries(tied, order))).toEqual(['a', 'b', 'c']);
    },
  );

  it('should ignore later updates', () => {
    const entries = [
      createTestIdiom('old', {
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-03T00:00:00.000Z',
      }),
      createTestIdiom('new', {
        createdAt: '2026-01-02T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      }),
    ];
    expect(getFileNames(sortEntries(entries, 'newest'))).toEqual([
      'new',
      'old',
    ]);
  });

  it('should sort Jyutping by plain character order', () => {
    // A language-aware comparison puts "a" before "B"
    const entries = [
      createTestIdiom('1', { termJyutping: 'B' }),
      createTestIdiom('2', { termJyutping: 'a' }),
    ];
    expect(getFileNames(sortEntries(entries, 'jyutping'))).toEqual(['1', '2']);
  });

  it('should leave the original list alone', () => {
    const original = [...entries];
    sortEntries(entries, 'newest');
    expect(entries).toEqual(original);
  });
});

describe('getSuggestions', () => {
  it('should suggest the newest four', () => {
    const entries = createTestIdioms(20).toReversed();
    expect(getFileNames(getSuggestions(entries))).toEqual([
      '001',
      '002',
      '003',
      '004',
    ]);
  });
});

describe('sampleSuggestions', () => {
  it('should pick four different entries', () => {
    const entries = createTestIdioms(6);

    for (let i = 0; i < 100; i++) {
      const fileNames = getFileNames(sampleSuggestions(entries));
      expect(new Set(fileNames).size).toBe(4);
    }
  });

  it('should pick what is left when there are few entries', () => {
    const fileNames = getFileNames(sampleSuggestions(createTestIdioms(2)));
    expect(fileNames.toSorted()).toEqual(['001', '002']);
  });

  it('should give every selection the same chance', () => {
    const entries = createTestIdioms(5);
    const counts = new Map<string, number>();

    // Every combination of the four picks: 5 * 4 * 3 * 2 equally likely outcomes
    for (let a = 0; a < 5; a++)
      for (let b = 0; b < 4; b++)
        for (let c = 0; c < 3; c++)
          for (let d = 0; d < 2; d++) {
            const values = [a / 5, b / 4, c / 3, d / 2];
            const selection = getFileNames(
              sampleSuggestions(entries, () => values.shift() ?? 0),
            ).join();
            counts.set(selection, (counts.get(selection) ?? 0) + 1);
          }

    expect(counts.size).toBe(120);
    expect(new Set(counts.values())).toEqual(new Set([1]));
  });

  it('should leave the original list alone', () => {
    const entries = createTestIdioms(6);
    sampleSuggestions(entries);
    expect(entries).toHaveLength(6);
  });
});
