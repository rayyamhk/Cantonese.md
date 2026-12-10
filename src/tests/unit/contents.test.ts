// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatProblems } from '@/features/entries/entries';
import { idiomEntries } from '@/features/idioms/idiomEntries';
import { idiomSearchParts } from '@/features/idioms/idiomSearchParts';
import { findMatches } from '@/features/search/entrySearch';

describe('Entries', () => {
  it('should have no problems', () => {
    expect(formatProblems(idiomEntries.problems())).toBe('');
  });
});

describe('Search', () => {
  // Only valid entries, so that a draft fails just the test above
  const summaries = idiomEntries.list({ skipInvalid: true });

  const withoutTones = (jyutping: string) => jyutping.replace(/\d/g, '');
  const withoutSpaces = (jyutping: string) => jyutping.replaceAll(' ', '');

  it.each<[string, (summary: (typeof summaries)[number]) => string]>([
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
  ])('should find every entry by its %s', (_, getQuery) => {
    const missing = summaries.filter(
      (summary) =>
        !findMatches(summaries, getQuery(summary), idiomSearchParts)!.includes(
          summary,
        ),
    );
    expect(missing.map(({ term }) => term)).toEqual([]);
  });

  it('should list first a term that starts with the query', () => {
    const queries = summaries.flatMap(({ term }) =>
      [...term].map((_, index, all) => all.slice(0, index + 1).join('')),
    );
    const misplaced = queries.filter(
      (query) =>
        !findMatches(summaries, query, idiomSearchParts)![0]!.term.startsWith(
          query,
        ),
    );
    expect(misplaced).toEqual([]);
  });
});

// There is code for idioms only. A new content type needs its own code, not
// only a folder of entries.
describe('src/contents', () => {
  it('should hold only the idioms', () => {
    const folders = fs
      .readdirSync(path.join(process.cwd(), 'src', 'contents'), {
        withFileTypes: true,
      })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);

    expect(
      folders,
      'Each content type has code of its own: see docs/adr/0002-organize-by-feature-without-a-content-type-registry.md',
    ).toEqual(['idioms']);
  });
});
