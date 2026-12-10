// @vitest-environment node

import { describe, expect, it } from 'vitest';
import { formatProblems } from '@/features/idioms/lib/entries';
import { idiomEntries } from '@/features/idioms/lib/idiomEntries';
import { phrasesFromIdioms } from '@/features/jyutping/lib/jyutpingPhrases';
import { findMatches } from '@/features/search/hooks/useSearch/entrySearch';

describe('idioms', () => {
  it('should have no problems', () => {
    expect(formatProblems(idiomEntries.problems())).toBe('');
  });
});

describe('search', () => {
  // Only valid idioms, so that a draft fails just the test above
  const idioms = idiomEntries.list({ skipInvalid: true });

  const withoutTones = (jyutping: string) => jyutping.replace(/\d/g, '');
  const withoutSpaces = (jyutping: string) => jyutping.replaceAll(' ', '');

  it.each<[string, (idiom: (typeof idioms)[number]) => string]>([
    ['term', ({ term }) => term],
    ['Jyutping', ({ termJyutping }) => termJyutping],
    [
      'Jyutping without tones',
      ({ termJyutping }) => withoutTones(termJyutping),
    ],
    [
      'Jyutping without spaces',
      ({ termJyutping }) => withoutSpaces(termJyutping),
    ],
    [
      'Jyutping without tones and spaces',
      ({ termJyutping }) => withoutSpaces(withoutTones(termJyutping)),
    ],
    ['whole idiom', ({ term, answer }) => `${term} ── ${answer}`],
  ])('should find every idiom by its %s', (_, getQuery) => {
    const missing = idioms.filter(
      (idiom) => !findMatches(idioms, getQuery(idiom))!.includes(idiom),
    );
    expect(missing.map(({ term }) => term)).toEqual([]);
  });

  it('should list first a term that starts with the query', () => {
    const queries = idioms.flatMap(({ term }) =>
      [...term].map((_, index, all) => all.slice(0, index + 1).join('')),
    );
    const misplaced = queries.filter(
      (query) => !findMatches(idioms, query)![0]!.term.startsWith(query),
    );
    expect(misplaced).toEqual([]);
  });
});

describe('Jyutping practice', () => {
  it('should give every idiom one syllable for each character', () => {
    const phrases = phrasesFromIdioms(idiomEntries.list({ skipInvalid: true }));

    expect(phrases.length).toBeGreaterThan(0);
    for (const { text, jyutping } of phrases) {
      expect(jyutping.split(' '), text).toHaveLength([...text].length);
    }
  });
});
