// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createTemporaryDirectory,
  createTestIdiomEntries,
} from '@/testing/mocks/idiomEntries';
import { main } from './generate-staticFiles';

const createOptions = () => ({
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
});

const generate = (outputFileName: string) => {
  const options = createOptions();
  main(options);
  return fs.readFileSync(
    path.join(options.outputDirectory, outputFileName),
    'utf8',
  );
};

describe('generate-sitemap', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return 0 on success', () => {
    const exitCode = main(createOptions());

    expect(console.log).toHaveBeenCalledWith(
      '✅ Generated sitemap at public/sitemap.xml (7 URLs)',
    );
    expect(console.log).toHaveBeenCalledWith(
      '✅ Generated Cloudflare _headers file to public/_headers (7 entries)',
    );
    expect(exitCode).toBe(0);
  });

  it('should include the XML declaration and urlset wrapper', () => {
    const xml = generate('sitemap.xml');

    expect(xml).toBe(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://cantonese.md/</loc>
    <changefreq>monthly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://cantonese.md/about-us</loc>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>https://cantonese.md/contribute</loc>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>https://cantonese.md/jyutping</loc>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>https://cantonese.md/idioms/${encodeURIComponent('賣魚佬沖涼')}</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
    <lastmod>2026-04-15T00:00:00.000Z</lastmod>
  </url>
  <url>
    <loc>https://cantonese.md/idioms/${encodeURIComponent('菠蘿雞')}</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
    <lastmod>2026-04-10T00:00:00.000Z</lastmod>
  </url>
  <url>
    <loc>https://cantonese.md/idioms</loc>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
    <lastmod>2026-04-15T00:00:00.000Z</lastmod>
  </url>
</urlset>`);
  });

  it('should generate the Cloudflare _headers content', () => {
    const headers = generate('_headers');

    expect(headers).toBe(`/_next/static/*
  Cache-Control: public, max-age=31536000, immutable

/assets/*
  Cache-Control: public, max-age=86400, s-maxage=86400
  Cloudflare-CDN-Cache-Control: max-age=2592000
  
/
  Cache-Control: public, max-age=0, must-revalidate, s-maxage=0
  Cloudflare-CDN-Cache-Control: max-age=604800

/about-us
  Cache-Control: public, max-age=0, must-revalidate, s-maxage=0
  Cloudflare-CDN-Cache-Control: max-age=604800

/contribute
  Cache-Control: public, max-age=0, must-revalidate, s-maxage=0
  Cloudflare-CDN-Cache-Control: max-age=604800

/jyutping
  Cache-Control: public, max-age=0, must-revalidate, s-maxage=0
  Cloudflare-CDN-Cache-Control: max-age=604800

/idioms
  Cache-Control: public, max-age=0, must-revalidate, s-maxage=0
  Cloudflare-CDN-Cache-Control: max-age=604800

/idioms/*
  Cache-Control: public, max-age=0, must-revalidate, s-maxage=0
  Cloudflare-CDN-Cache-Control: max-age=604800

/api/*
  Cache-Control: public, max-age=0, must-revalidate, s-maxage=0
  Cloudflare-CDN-Cache-Control: max-age=604800
`);
  });
});
