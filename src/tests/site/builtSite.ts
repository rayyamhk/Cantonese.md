// Reads the built site from out/. It works out every address from the files alone,
// without `@/lib/addresses`, so that the tests can compare the two.

import fs from 'node:fs';
import path from 'node:path';
import type { ContentType } from '@/configurations/registry';
import type { EntrySummary } from '@/configurations/types';

const DIRECTORY = path.join(process.cwd(), 'out');
const HOST = 'cantonese.md';

export type Page = {
  path: string; // With readable Chinese
  canonicalUrl: string; // What it should be
  document: Document;
};

const listFiles = () => {
  if (!fs.existsSync(path.join(DIRECTORY, 'index.html'))) {
    throw new Error('There is no built site in out/. Run `pnpm build` first.');
  }

  return fs
    .readdirSync(DIRECTORY, { recursive: true, encoding: 'utf8' })
    .filter((file) => fs.statSync(path.join(DIRECTORY, file)).isFile());
};

const read = (file: string) =>
  fs.readFileSync(path.join(DIRECTORY, file), 'utf8');

const parse = (file: string, type: DOMParserSupportedType) =>
  new DOMParser().parseFromString(read(file), type);

const toPage = (file: string): Page => {
  const pagePath = `/${file.replace(/\.html$/, '').replace(/^index$/, '')}`;
  const encodedPath = pagePath.split('/').map(encodeURIComponent).join('/');

  return {
    path: pagePath,
    canonicalUrl: `https://${HOST}${encodedPath}`,
    document: parse(file, 'text/html'),
  };
};

const files = listFiles();

// The 404 page has no address of its own
export const pages = files
  .filter((file) => file.endsWith('.html') && file !== '404.html')
  .map(toPage);

const otherFiles = files.filter((file) => !file.endsWith('.html'));

export const fileUrls = new Set(
  otherFiles.map((file) => `https://${HOST}/${file}`),
);

// Everything a link can lead to
export const linkTargets = new Set([
  ...pages.map((page) => page.path),
  ...otherFiles.map((file) => `/${file}`),
]);

export type FontFace = {
  file: string;
  family: string;
  unicodeRange: string;
};

// Every @font-face rule in the built stylesheets
export const fontFaces: FontFace[] = otherFiles
  .filter((file) => file.endsWith('.css'))
  .flatMap((file) =>
    [...read(file).matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body]) => {
      const get = (property: string) =>
        body?.match(new RegExp(`${property}:([^;]*)`))?.[1]?.trim() ?? '';
      return {
        file,
        family: get('font-family'),
        unicodeRange: get('unicode-range'),
      };
    }),
  );

export const sitemapUrls = [
  ...parse('sitemap.xml', 'application/xml').querySelectorAll('loc'),
].map((loc) => loc.textContent);

// The public JSON file of a content type
export const getSummaries = (contentType: ContentType): EntrySummary[] =>
  JSON.parse(read(`api/${contentType}.json`));

// The values of a meta tag, which a page can have any number of
export const getMeta = ({ document }: Page, name: string) => {
  const attribute = /^(og|article):/.test(name) ? 'property' : 'name';

  return [
    ...document.head.querySelectorAll(`meta[${attribute}="${name}"]`),
  ].map((meta) => meta.getAttribute('content'));
};

const decode = (text: string) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text; // Malformed, so it leads nowhere
  }
};

// Where the selected elements of a page lead to within the site
export const getInternalPaths = (page: Page, selector: string) =>
  [...page.document.querySelectorAll(selector)].flatMap((element) => {
    const link =
      element.getAttribute('href') ?? element.getAttribute('src') ?? '';
    const url = URL.parse(link, page.canonicalUrl);

    if (!url) return [link]; // Malformed, so it leads nowhere
    return [HOST, `www.${HOST}`].includes(url.hostname)
      ? [decode(url.pathname)]
      : [];
  });

// Every script of JSON-LD on a page, or undefined in place of a malformed one
export const getJsonLd = ({ document }: Page): unknown[] =>
  [...document.querySelectorAll('script[type="application/ld+json"]')].map(
    ({ textContent }) => {
      try {
        return JSON.parse(textContent);
      } catch {
        return undefined;
      }
    },
  );

export type JsonLdNode = Record<string, unknown>;

// The nodes that a page describes
export const getJsonLdNodes = (page: Page): JsonLdNode[] =>
  getJsonLd(page).flatMap((jsonLd) => Object(jsonLd)['@graph'] ?? []);

const listNestedNodes = (value: unknown): JsonLdNode[] => {
  if (typeof value !== 'object' || value === null) return [];

  return Object.values(value).flatMap((child: unknown) => {
    const isNode = typeof child === 'object' && !Array.isArray(child);
    const nodes = isNode && child ? [child as JsonLdNode] : [];
    return [...nodes, ...listNestedNodes(child)];
  });
};

// The ids of the nodes that a page refers to inside the nodes it describes
export const getJsonLdReferences = (page: Page) =>
  getJsonLdNodes(page)
    .flatMap(listNestedNodes)
    .filter((node) => '@id' in node)
    .map((node) => node['@id']);
