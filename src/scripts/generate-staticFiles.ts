import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { contentRegistry, contentTypes } from '@/configurations/registry';
import { addresses, dataAddresses, staticPageAddresses } from '@/lib/addresses';
import { entries as siteEntries, type Entries } from '@/lib/entries';

type SitemapEntry = {
  loc: string;
  changefreq: string;
  priority: string;
  lastmod?: string;
};

type Options = {
  entries?: Entries;
  outputDirectory?: string;
};

const indent = (str: string, level: number) => '  '.repeat(level) + str;

const generateSitemap = (entries: Entries, outputDirectory: string) => {
  const outputPath = path.join(outputDirectory, 'sitemap.xml');
  const urls: SitemapEntry[] = [];

  staticPageAddresses.forEach((address) => {
    // There is no accurate way to get the lastmod for static pages
    urls.push({
      loc: address.canonicalUrl,
      changefreq: 'monthly',
      priority: address === addresses.home ? '1.0' : '0.7',
    });
  });

  // Content list + detail pages
  Object.values(contentRegistry).forEach(({ contentType }) => {
    // Detail pages
    const summaries = entries.list(contentType);
    const mostRecentUpdatedAtInMilliseconds = Math.max(
      ...summaries.map((summary) => new Date(summary.updatedAt).getTime()),
    );
    const mostRecentUpdatedAt = new Date(
      mostRecentUpdatedAtInMilliseconds,
    ).toISOString();
    summaries.forEach(({ fileName, updatedAt }) => {
      urls.push({
        loc: addresses.entry({ contentType, fileName }).canonicalUrl,
        changefreq: 'monthly',
        priority: '0.6',
        lastmod: updatedAt,
      });
    });

    // List page
    urls.push({
      loc: addresses.list(contentType).canonicalUrl,
      changefreq: 'weekly',
      priority: '0.8',
      lastmod: mostRecentUpdatedAt,
    });
  });

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.flatMap((url) => [
      indent(`<url>`, 1),
      indent(`<loc>${url.loc}</loc>`, 2),
      indent(`<changefreq>${url.changefreq}</changefreq>`, 2),
      indent(`<priority>${url.priority}</priority>`, 2),
      url.lastmod && indent(`<lastmod>${url.lastmod}</lastmod>`, 2),
      indent(`</url>`, 1),
    ]),
    '</urlset>',
  ]
    .filter((line) => !!line)
    .join('\n');

  fs.writeFileSync(outputPath, xml, 'utf8');
  console.log(
    `✅ Generated sitemap at public/sitemap.xml (${urls.length} URLs)`,
  );
};

const generateCloudflareHeaders = (outputDirectory: string) => {
  const outputPath = path.join(outputDirectory, '_headers');
  const paths = [
    ...staticPageAddresses.map(({ path }) => path),
    ...contentTypes.flatMap((contentType) => {
      const { path } = addresses.list(contentType);
      return [path, `${path}/*`];
    }),
    `${dataAddresses.directory}/*`,
  ];
  const lines = paths.flatMap((path) => [
    `${path}`,
    '  Cache-Control: public, max-age=0, must-revalidate, s-maxage=0',
    '  Cloudflare-CDN-Cache-Control: max-age=604800',
    '',
  ]);

  const content = `/_next/static/*
  Cache-Control: public, max-age=31536000, immutable

/assets/*
  Cache-Control: public, max-age=86400, s-maxage=86400
  Cloudflare-CDN-Cache-Control: max-age=2592000
  
${lines.join('\n')}`;

  fs.writeFileSync(outputPath, content, 'utf8');
  console.log(
    `✅ Generated Cloudflare _headers file to public/_headers (${paths.length} entries)`,
  );
};

export const main = ({
  entries = siteEntries,
  outputDirectory = path.join(process.cwd(), 'public'),
}: Options = {}) => {
  generateSitemap(entries, outputDirectory);
  generateCloudflareHeaders(outputDirectory);
  return 0;
};

const entryPointPath = process.argv[1];

if (entryPointPath && import.meta.url === pathToFileURL(entryPointPath).href) {
  process.exitCode = main();
}
