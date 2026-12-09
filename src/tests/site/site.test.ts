// Each test collects every problem before it fails, so that all of them are listed

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { addresses, staticPageAddresses } from '@/lib/addresses';
import { contentTypes, type ContentType } from '@/configurations/registry';
import {
  fontFaces,
  getInternalPaths,
  getJsonLd,
  getJsonLdNodes,
  getJsonLdReferences,
  linkTargets,
  pages,
  sitemapUrls,
  type JsonLdNode,
  type Page,
} from './builtSite';

// Lists the files itself, so it notices an entry that the build has overlooked
const entryFiles = fs
  .readdirSync('src/contents', { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.md'));

const toEntryAddress = (file: string) =>
  addresses.entry({
    contentType: path.dirname(file) as ContentType,
    fileName: path.basename(file, '.md'),
  });

const expectedUrls = [
  ...staticPageAddresses,
  ...contentTypes.map(addresses.list),
  ...entryFiles.map(toEntryAddress),
].map(({ canonicalUrl }) => canonicalUrl);

const builtUrls = pages.map(({ canonicalUrl }) => canonicalUrl);

const getListPages = (contentType: ContentType) =>
  pages.filter(
    (page) => page.canonicalUrl === addresses.list(contentType).canonicalUrl,
  );

const getEntryPages = (contentType: ContentType) =>
  pages.filter((page) =>
    page.canonicalUrl.startsWith(
      `${addresses.list(contentType).canonicalUrl}/`,
    ),
  );

const toPaths = (somePages: Page[]) => somePages.map(({ path }) => path);

// Decoded, so that the Chinese in a failure is readable
const compareUrls = (actual: string[], expected: string[]) => ({
  missing: expected.filter((url) => !actual.includes(url)).map(decodeURI),
  unexpected: actual.filter((url) => !expected.includes(url)).map(decodeURI),
});

describe('the site', () => {
  it('should have a page for every static page, content type and entry', () => {
    expect(compareUrls(builtUrls, expectedUrls)).toEqual({
      missing: [],
      unexpected: [],
    });
  });

  it('should list every page in the sitemap, and nothing else', () => {
    expect(compareUrls(sitemapUrls, builtUrls)).toEqual({
      missing: [],
      unexpected: [],
    });
  });

  // A Chinese font comes in about a hundred ranges of characters, and the
  // stylesheet that declares them blocks the first paint. A variable font
  // covers every weight with one file per range, instead of one per weight.
  it('should declare each range of a font once, whatever its weight', () => {
    const groups = Map.groupBy(
      fontFaces,
      ({ file, family, unicodeRange }) => `${file} ${family} ${unicodeRange}`,
    );
    const problems = [...groups.values()].flatMap(([face, ...others]) =>
      face && others.length > 0
        ? [
            `${face.file}: ${face.family} ${face.unicodeRange.slice(0, 30)}… is declared ${others.length + 1} times`,
          ]
        : [],
    );

    expect(problems).toEqual([]);
  });
});

describe('every page', () => {
  it('should end its title with the site name, and name it only there', () => {
    const problems = pages.flatMap(({ path, document }) => {
      const titles = [...document.head.querySelectorAll('title')].map(
        ({ textContent }) => textContent,
      );
      const isCorrect = (title: string) =>
        title.endsWith(' | Cantonese.md') &&
        title.indexOf('Cantonese.md') === title.lastIndexOf('Cantonese.md');

      return titles.length === 1 && titles.every(isCorrect)
        ? []
        : [{ path, titles }];
    });

    expect(problems).toEqual([]);
  });

  it('should have exactly one h1', () => {
    const problems = pages.filter(
      ({ document }) => document.querySelectorAll('h1').length !== 1,
    );

    expect(toPaths(problems)).toEqual([]);
  });

  it('should declare its own canonical address, and no other', () => {
    const problems = pages.flatMap(({ path, canonicalUrl, document }) => {
      // Search engines ignore it outside the head
      const urls = [
        ...document.head.querySelectorAll('link[rel~="canonical"]'),
      ].map((link) => link.getAttribute('href'));

      return urls.length === 1 && urls.includes(canonicalUrl)
        ? []
        : [{ path, urls }];
    });

    expect(problems).toEqual([]);
  });

  it('should only use links and files that exist', () => {
    const problems = pages.flatMap((page) =>
      getInternalPaths(page, '[href], [src]')
        .filter((path) => !linkTargets.has(path))
        .map((path) => `${page.path} leads to ${path}`),
    );

    expect(problems).toEqual([]);
  });

  // Screen readers list links apart from buttons, and announce what each one does
  it('should announce every link as a link', () => {
    const problems = pages.flatMap(({ path, document }) =>
      [...document.querySelectorAll('[href][role]:not([role=link])')].map(
        (element) =>
          `${path}: "${element.textContent}" is announced as a ${element.getAttribute('role')}`,
      ),
    );

    expect(problems).toEqual([]);
  });

  it('should link to another page', () => {
    const problems = pages.filter(
      (page) =>
        !getInternalPaths(page, 'a[href]').some((path) => path !== page.path),
    );

    expect(toPaths(problems)).toEqual([]);
  });
});

describe.each(contentTypes)('every list page and entry page of %s', (type) => {
  it('should link to another entry in its HTML', () => {
    const entryPages = getEntryPages(type);

    const problems = [...getListPages(type), ...entryPages].filter((page) => {
      const links = getInternalPaths(page, 'a[href]');
      const others = entryPages.filter((entryPage) => entryPage !== page);

      // The only entry has no other entry to link to
      return (
        others.length > 0 && !others.some(({ path }) => links.includes(path))
      );
    });

    expect(toPaths(problems)).toEqual([]);
  });
});

describe('JSON-LD', () => {
  const nodes = pages.flatMap(getJsonLdNodes);

  const getIds = (someNodes: JsonLdNode[]) =>
    new Set(
      someNodes.filter((node) => '@id' in node).map((node) => node['@id']),
    );

  const isOfType = (type: string) => (node: JsonLdNode) =>
    node['@type'] === type;

  it('should be valid JSON on every page', () => {
    const problems = pages.filter((page) =>
      getJsonLd(page).includes(undefined),
    );

    expect(toPaths(problems)).toEqual([]);
  });

  it('should describe every page as one web page at its canonical address', () => {
    const problems = pages.filter((page) => {
      const webPages = getJsonLdNodes(page).filter(isOfType('WebPage'));
      return !(
        webPages.length === 1 && webPages[0]!['url'] === page.canonicalUrl
      );
    });

    expect(toPaths(problems)).toEqual([]);
  });

  it('should only refer to nodes that exist', () => {
    const ids = getIds(nodes);

    const problems = pages.flatMap((page) =>
      getJsonLdReferences(page)
        .filter((id) => !ids.has(id))
        .map((id) => `${page.path} refers to ${String(id)}`),
    );

    expect(problems).toEqual([]);
  });

  it('should connect nodes on the idiom list page and every idiom page', () => {
    const problems = [
      ...getListPages('idioms'),
      ...getEntryPages('idioms'),
    ].filter((page) => getJsonLdReferences(page).length === 0);

    expect(toPaths(problems)).toEqual([]);
  });

  it('should put the term of every idiom page in a term set', () => {
    const termSetIds = getIds(nodes.filter(isOfType('DefinedTermSet')));

    const isInTermSet = (term: JsonLdNode) => {
      const termSet = term['inDefinedTermSet'] as JsonLdNode | undefined;
      return termSetIds.has(termSet?.['@id']);
    };

    const problems = getEntryPages('idioms').filter((page) => {
      const terms = getJsonLdNodes(page).filter(isOfType('DefinedTerm'));
      return terms.length === 0 || !terms.every(isInTermSet);
    });

    expect(toPaths(problems)).toEqual([]);
  });
});
