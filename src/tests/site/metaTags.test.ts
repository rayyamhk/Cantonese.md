// Checks the meta tags of every page against the rest of the built site

import { isDeepStrictEqual } from 'node:util';
import { expect, it } from 'vitest';
import { contentTypes } from '@/configurations/registry';
import type { EntrySummary } from '@/configurations/types';
import { addresses } from '@/lib/addresses';
import {
  fileUrls,
  getJsonLdNodes,
  getMeta,
  getSummaries,
  pages,
  type Page,
} from './builtSite';

const summaries = new Map(
  contentTypes
    .flatMap(getSummaries)
    .map((summary) => [
      addresses.idiom(summary.fileName).canonicalUrl,
      summary,
    ]),
);

const isEntryPage = ({ canonicalUrl }: Page) => summaries.has(canonicalUrl);

// No values, unless the page is that of an entry
const getFromSummary = (
  { canonicalUrl }: Page,
  getValues: (summary: EntrySummary) => string[],
) => {
  const summary = summaries.get(canonicalUrl);
  return summary ? getValues(summary) : [];
};

const getAuthors = ({ contributors }: EntrySummary) =>
  contributors
    .filter((contributor) => 'login' in contributor)
    .map(({ login }) => `https://github.com/${login}`);

const getTitle = ({ document }: Page) => document.title;

// A page whose JSON-LD has none is only compared with its own tags
const getDescription = (page: Page) => {
  const webPage = getJsonLdNodes(page).find(
    (node) => node['@type'] === 'WebPage',
  );
  const description =
    webPage?.['description'] ?? getMeta(page, 'og:description')[0];

  return description || 'any description';
};

// Every value that a page should have for each tag
const expectedMeta: Record<string, (page: Page) => unknown[]> = {
  description: (page) => [getDescription(page)],
  'og:title': (page) => [getTitle(page)],
  'og:description': (page) => [getDescription(page)],
  'og:url': (page) => [page.canonicalUrl],
  'og:site_name': () => ['Cantonese.md'],
  'og:locale': () => ['zh_HK'],
  'og:type': (page) => [isEntryPage(page) ? 'article' : 'website'],
  'article:published_time': (page) =>
    getFromSummary(page, ({ createdAt }) => [createdAt]),
  'article:modified_time': (page) =>
    getFromSummary(page, ({ updatedAt }) => [updatedAt]),
  'article:author': (page) => getFromSummary(page, getAuthors),
  'twitter:card': () => ['summary_large_image'],
  'twitter:title': (page) => [getTitle(page)],
  'twitter:description': (page) => [getDescription(page)],
};

it.each(Object.entries(expectedMeta))(
  'should give every page the right %s',
  (name, getExpected) => {
    const problems = pages.flatMap((page) => {
      const actual = getMeta(page, name);
      const expected = getExpected(page);

      return isDeepStrictEqual(actual, expected)
        ? []
        : [{ path: page.path, actual, expected }];
    });

    expect(problems).toEqual([]);
  },
);

it.each(['og:image', 'twitter:image'])(
  'should give every page one %s that exists',
  (name) => {
    const problems = pages.flatMap((page) => {
      const [image = '', ...others] = getMeta(page, name).map(String);

      return fileUrls.has(image) && others.length === 0
        ? []
        : [{ path: page.path, images: [image, ...others] }];
    });

    expect(problems).toEqual([]);
  },
);

it.each([
  ['title', getTitle],
  ['description', getDescription],
])('should give every page a %s of its own', (_, getText) => {
  const problems = [...Map.groupBy(pages, getText)]
    .filter(([, samePages]) => samePages.length > 1)
    .map(([text, samePages]) => ({
      text,
      paths: samePages.map(({ path }) => path),
    }));

  expect(problems).toEqual([]);
});
