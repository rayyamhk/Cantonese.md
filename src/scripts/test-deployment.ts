// Runs with Node alone, so that CI can run it without installing anything:
// import only Node.js and relative paths, as Node knows no @/ alias.

import { addresses, dataAddresses } from '../lib/addresses.ts';

type Expected = {
  status: number;
  contentType?: string; // Unchecked when not given
  location?: string; // The path a redirect sends to, on the same site
  headers?: Record<string, string>;
};

type Options = {
  args?: string[];
  attempts?: number;
  delay?: number; // Between attempts, in milliseconds
  timeout?: number; // For each request, in milliseconds
};

// Written out here, so that a mistake in `_headers` cannot change what is expected
const cachedUntilPurged = {
  'cache-control': 'public, max-age=0, must-revalidate, s-maxage=0',
  'cloudflare-cdn-cache-control': 'max-age=604800',
};

const page: Expected = {
  status: 200,
  contentType: 'text/html; charset=utf-8',
  headers: { ...cachedUntilPurged, 'x-frame-options': 'DENY' },
};

const json: Expected = {
  status: 200,
  contentType: 'application/json',
  headers: cachedUntilPurged,
};

const script: Expected = {
  status: 200,
  contentType: 'application/javascript',
  headers: { 'cache-control': 'public, max-age=31536000, immutable' },
};

const image: Expected = {
  status: 200,
  contentType: 'image/webp',
  headers: {
    'cache-control': 'public, max-age=86400, s-maxage=86400',
    'cloudflare-cdn-cache-control': 'max-age=2592000',
  },
};

const favicon: Expected = {
  ...image,
  contentType: 'image/vnd.microsoft.icon',
};

// /jyutping was 粵拼練習 before it moved: see docs/adr/0003
const redirectToPractice: Expected = {
  status: 302,
  location: '/jyutping/practice',
};

// The Function takes only POST. Without it, this would be the 404 page.
const tallyFunction: Expected = { status: 405 };

// The path of a redirect's location, when it stays on the same site
const toLocalPath = (location: string | null, origin: string) => {
  if (location === null) return null;
  const url = new URL(location, origin);
  return url.origin === origin ? url.pathname + url.search : location;
};

const findLink = (html: string, start: string, end: string) =>
  [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
    .map(([, link]) => link!)
    .find((link) => link.startsWith(start) && link.endsWith(end));

const parseEntries = (json: string) => {
  try {
    return JSON.parse(json) as { fileName: string }[];
  } catch {
    return [];
  }
};

// Every difference between what the deployment sends and what is expected
const findProblems = async (origin: string, timeout: number) => {
  const problems: string[] = [];

  // The body of a successful answer
  const check = async (path: string | undefined, expected: Expected) => {
    if (!path) return undefined;

    try {
      const response = await fetch(new URL(path, origin), {
        redirect: 'manual',
        signal: AbortSignal.timeout(timeout),
      });

      const { headers } = response;
      const differences = Object.entries({
        status: [expected.status, response.status],
        ...(expected.contentType && {
          'content-type': [expected.contentType, headers.get('content-type')],
        }),
        ...(expected.location && {
          location: [
            expected.location,
            toLocalPath(headers.get('location'), origin),
          ],
        }),
        ...Object.fromEntries(
          Object.entries(expected.headers ?? {}).map(([name, value]) => [
            name,
            [value, headers.get(name)],
          ]),
        ),
      }).filter(([, [want, got]]) => want !== got);

      differences.forEach(([name, [want, got]]) =>
        problems.push(
          `${decodeURI(path)}: expected ${name} ${JSON.stringify(want)}, got ${JSON.stringify(got)}`,
        ),
      );

      return response.ok ? await response.text() : undefined;
    } catch (error) {
      // Such as a timeout, or a connection that was refused or broke off
      const { message, cause } = error as Error & { cause?: { code?: string } };
      const code = cause?.code ? ` (${cause.code})` : '';
      problems.push(`${decodeURI(path)}: ${message}${code}`);
      return undefined;
    }
  };

  const list = addresses.idioms;
  const summariesPath = dataAddresses.idiomSummaries;
  const [home, entries] = await Promise.all([
    check(addresses.home.path, page),
    check(summariesPath, json),
    check(list.path, page),
    check(addresses.aboutUs.path, page),
    check(addresses.contribute.path, page),
    check('/jyutping', redirectToPractice),
    check('/api/tally', tallyFunction),
    check('/robots.txt', {
      status: 200,
      contentType: 'text/plain; charset=utf-8',
      headers: cachedUntilPurged,
    }),
    check('/sitemap.xml', {
      status: 200,
      contentType: 'application/xml',
      headers: cachedUntilPurged,
    }),
    check('/favicon.ico', favicon),
    check(`${list.path}/no-such-entry`, { ...page, status: 404, headers: {} }),
  ]);

  // An entry, a script and an image that this deployment has
  const [entry] = parseEntries(entries ?? '[]');
  const scriptPath = findLink(home ?? '', '/_next/static/', '.js');
  const imagePath = findLink(home ?? '', '/assets/', '.webp');

  await Promise.all([
    check(entry && addresses.idiom(entry.fileName).path, page),
    check(scriptPath, script),
    check(imagePath, image),
  ]);

  if (entries !== undefined && !entry) {
    problems.push(`${summariesPath}: no entry to check`);
  }
  if (home !== undefined && !scriptPath) {
    problems.push('/: no script to check');
  }
  if (home !== undefined && !imagePath) {
    problems.push('/: no image in /assets/ to check');
  }

  return problems;
};

export const main = async ({
  args = process.argv.slice(2),
  attempts = 12,
  delay = 5000,
  timeout = 10_000,
}: Options = {}) => {
  const [address = ''] = args;
  const url = URL.canParse(address) ? new URL(address) : undefined;

  if (url?.protocol !== 'https:' && url?.protocol !== 'http:') {
    console.error(
      '❌ Give the address of a deployment, such as https://abc123.cantonese-md-58z.pages.dev',
    );
    return 1;
  }

  const { origin, hostname } = url;

  // Before the second purge, a request to it could keep an old page cached for 7 days
  if (/(^|\.)cantonese\.md\.?$/.test(hostname)) {
    console.error(
      '❌ Test the pages.dev address of a deployment, never cantonese.md',
    );
    return 1;
  }

  // A new deployment can take a moment to answer
  for (let attempt = 1; ; attempt++) {
    const problems = await findProblems(origin, timeout);

    if (problems.length === 0) {
      console.log(`✅ ${origin} answers as expected`);
      return 0;
    }

    if (attempt === attempts) {
      console.error(`❌ ${origin} does not answer as expected:`);
      problems.forEach((problem) => console.error(`   ${problem}`));
      return 1;
    }

    console.log(
      `⏳ Not as expected yet, trying again (${attempt}/${attempts})`,
    );
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
};

if (import.meta.main) {
  process.exitCode = await main();
}
