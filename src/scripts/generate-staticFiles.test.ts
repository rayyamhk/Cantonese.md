// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addresses, dataAddresses, staticPageAddresses } from '@/lib/addresses';
import {
  createTemporaryDirectory,
  createTestIdiomEntries,
} from '@/testing/mocks/idiomEntries';
import { main } from './generate-staticFiles';

const generate = () => {
  const options = {
    entries: createTestIdiomEntries({
      賣魚佬沖涼: {
        createdAt: '2026-04-02T00:00:00.000Z',
        updatedAt: '2026-04-15T00:00:00.000Z',
      },
      菠蘿雞: {
        createdAt: '2026-04-01T00:00:00.000Z',
        updatedAt: '2026-04-10T00:00:00.000Z',
      },
    }).entries,
    outputDirectory: createTemporaryDirectory(),
  };
  const exitCode = main(options);
  const read = (name: string) =>
    fs.readFileSync(path.join(options.outputDirectory, name), 'utf8');

  return { exitCode, read };
};

// Each <url> of the sitemap, by its address
const readSitemap = (xml: string) =>
  new Map(
    [...xml.matchAll(/<url>(.*?)<\/url>/gs)].map(([, url]) => {
      const get = (tag: string) =>
        url!.match(new RegExp(`<${tag}>(.*)</${tag}>`))?.[1];
      return [
        get('loc'),
        { priority: get('priority'), lastmod: get('lastmod') },
      ];
    }),
  );

// Each path of the _headers file, with its headers
const readHeaders = (text: string) =>
  text
    .split(/\n\s*\n/)
    .filter((block) => block.trim())
    .map((block) => {
      const [path, ...headers] = block.trim().split('\n');
      return { path, headers: headers.map((header) => header.trim()) };
    });

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
});

it('should succeed', () => {
  expect(generate().exitCode).toBe(0);
});

describe('sitemap.xml', () => {
  const xml = () => generate().read('sitemap.xml');

  it('should be a sitemap', () => {
    expect(xml()).toMatch(
      /^<\?xml version="1.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">\n.*<\/urlset>$/s,
    );
  });

  it('should rank the home page first, then the list, the other pages and the idioms', () => {
    const urls = readSitemap(xml());
    const priorityOf = ({ canonicalUrl }: { canonicalUrl: string }) =>
      urls.get(canonicalUrl)?.priority;

    expect(priorityOf(addresses.home)).toBe('1.0');
    expect(priorityOf(addresses.idioms)).toBe('0.8');
    staticPageAddresses
      .filter((address) => address !== addresses.home)
      .forEach((address) => expect(priorityOf(address)).toBe('0.7'));
    expect(priorityOf(addresses.idiom('菠蘿雞'))).toBe('0.6');
  });

  it('should date each idiom by its last update, and the list by the latest one', () => {
    const urls = readSitemap(xml());
    const lastmodOf = ({ canonicalUrl }: { canonicalUrl: string }) =>
      urls.get(canonicalUrl)?.lastmod;

    expect(lastmodOf(addresses.idiom('菠蘿雞'))).toBe(
      '2026-04-10T00:00:00.000Z',
    );
    expect(lastmodOf(addresses.idiom('賣魚佬沖涼'))).toBe(
      '2026-04-15T00:00:00.000Z',
    );
    expect(lastmodOf(addresses.idioms)).toBe('2026-04-15T00:00:00.000Z');
  });

  // Nothing tells when the copy of a static page last changed
  it('should not date the static pages', () => {
    const urls = readSitemap(xml());

    staticPageAddresses.forEach(({ canonicalUrl }) =>
      expect(urls.get(canonicalUrl)?.lastmod).toBeUndefined(),
    );
  });
});

describe('_headers', () => {
  const headers = () => readHeaders(generate().read('_headers'));

  const headersOf = (path: string) =>
    headers().find((block) => block.path === path)?.headers;

  it('should give each path its headers once', () => {
    const paths = headers().map(({ path }) => path);
    expect(new Set(paths).size).toBe(paths.length);
  });

  // Their addresses change with every build, or with their content
  it('should keep the files of the build for a year', () => {
    ['/_next/static/*', '/_next/data/*'].forEach((path) =>
      expect(headersOf(path), path).toEqual([
        'Cache-Control: public, max-age=31536000, immutable',
      ]),
    );
  });

  it('should keep the images for a day in browsers and 30 days at Cloudflare', () => {
    ['/assets/*', '/favicon.ico'].forEach((path) =>
      expect(headersOf(path), path).toEqual([
        'Cache-Control: public, max-age=86400, s-maxage=86400',
        'Cloudflare-CDN-Cache-Control: max-age=2592000',
      ]),
    );
  });

  // A deploy purges Cloudflare, but cannot reach what browsers keep
  it('should keep every page, the data and the files for crawlers at Cloudflare only', () => {
    const paths = [
      ...staticPageAddresses.map(({ path }) => path),
      addresses.idioms.path,
      `${addresses.idioms.path}/*`,
      `${dataAddresses.directory}/*`,
      '/robots.txt',
      '/sitemap.xml',
    ];

    paths.forEach((path) =>
      expect(headersOf(path), path).toEqual([
        'Cache-Control: public, max-age=0, must-revalidate, s-maxage=0',
        'Cloudflare-CDN-Cache-Control: max-age=604800',
      ]),
    );
  });

  it('should not let any site show a page in a frame', () => {
    expect(headersOf('/*')).toEqual(['X-Frame-Options: DENY']);
  });

  // Only cantonese.md should be found
  it('should keep the pages.dev copy of the site out of search engines', () => {
    expect(headersOf('https://:project.pages.dev/*')).toEqual([
      'X-Robots-Tag: noindex',
    ]);
  });
});

describe('_redirects', () => {
  // Each rule, without the comments
  const rules = () =>
    generate()
      .read('_redirects')
      .split('\n')
      .filter((line) => line.trim() && !line.startsWith('#'))
      .map((line) => line.split(/\s+/));

  // Cloudflare matches each form of an address on its own
  it('should send /jyutping, with or without its slash, to 粵拼練習 for now', () => {
    expect(rules()).toEqual([
      ['/jyutping', addresses.jyutpingPractice.path, '302'],
      ['/jyutping/', addresses.jyutpingPractice.path, '302'],
    ]);
  });
});
