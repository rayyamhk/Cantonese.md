// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { contentRegistry, contentTypes } from '@/configurations/registry';
import { renderers } from '@/configurations/renderers';
import { ContentTypeSchema } from '@/configurations/schemas/contentTypeSchema';
import { searchProviders } from '@/configurations/searchProviders';
import { seoProviders } from '@/configurations/seoProviders';
import { entries, formatProblems } from '@/lib/entries';
import { findMatches } from '@/lib/entrySearch';

describe('Entries', () => {
  it('should have no problems', () => {
    expect(formatProblems(entries.problems())).toBe('');
  });
});

describe('Search', () => {
  // Only valid entries, so that a draft fails just the test above
  const summaries = contentTypes.flatMap((contentType) =>
    entries.list(contentType, { skipInvalid: true }),
  );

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
        !findMatches(summaries, getQuery(summary))!.includes(summary),
    );
    expect(missing.map(({ term }) => term)).toEqual([]);
  });

  it('should list first a term that starts with the query', () => {
    const queries = summaries.flatMap(({ term }) =>
      [...term].map((_, index, all) => all.slice(0, index + 1).join('')),
    );
    const misplaced = queries.filter(
      (query) => !findMatches(summaries, query)![0]!.term.startsWith(query),
    );
    expect(misplaced).toEqual([]);
  });
});

describe('Content type registration completeness', () => {
  const contentDirectory = path.join(process.cwd(), 'src', 'contents');
  const contentTypeDirectories = fs
    .readdirSync(contentDirectory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

  it.each(contentTypeDirectories)(
    'should ensure directory "%s" has a corresponding entry in ContentTypeSchema',
    (directory) => {
      expect(
        ContentTypeSchema.safeParse(directory).success,
        `Content type "${directory}" has a directory but is missing from ContentTypeSchema`,
      ).toBe(true);
    },
  );

  it.each(contentTypeDirectories)(
    'should ensure content type "%s" is registered in contentRegistry',
    (directory) => {
      expect(
        directory in contentRegistry,
        `Content type "${directory}" is missing from contentRegistry`,
      ).toBe(true);
    },
  );

  // Each content type owns its pages (see docs/adr/0001-content-types-own-their-pages.md)
  it.each(contentTypeDirectories)(
    'should ensure content type "%s" has a list page and an entry page',
    (contentType) => {
      const pageDirectory = path.join(process.cwd(), 'src', 'pages');
      const missing = ['index.tsx', '[fileName].tsx'].filter(
        (page) => !fs.existsSync(path.join(pageDirectory, contentType, page)),
      );
      expect(
        missing,
        `Content type "${contentType}" is missing pages in src/pages/${contentType}`,
      ).toEqual([]);
    },
  );

  it.each(contentTypeDirectories)(
    'should ensure content type "%s" is registered in renderers',
    (contentType) => {
      expect(
        contentType in renderers,
        `Content type "${contentType}" is missing from renderers`,
      ).toBe(true);
    },
  );

  it.each(contentTypeDirectories)(
    'should ensure content type "%s" is registered in searchProviders',
    (contentType) => {
      expect(
        contentType in searchProviders,
        `Content type "${contentType}" is missing from searchProviders`,
      ).toBe(true);
    },
  );

  it.each(contentTypeDirectories)(
    'should ensure content type "%s" is registered in seoProviders',
    (contentType) => {
      expect(
        contentType in seoProviders,
        `Content type "${contentType}" is missing from seoProviders`,
      ).toBe(true);
    },
  );
});
