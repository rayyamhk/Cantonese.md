// @vitest-environment node

import { spawnSync } from 'node:child_process';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { beforeEach, expect, it, onTestFinished, vi } from 'vitest';
import { main } from './test-deployment';

type Response = {
  status: number;
  headers: Record<string, string>;
  body?: string;
  breaks?: 'before the headers' | 'in the body' | 'the connection';
};

const page = (body = '') => ({
  status: 200,
  headers: {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'public, max-age=0, must-revalidate, s-maxage=0',
    'Cloudflare-CDN-Cache-Control': 'max-age=604800',
    'X-Frame-Options': 'DENY',
  },
  body,
});

// What a correct deployment answers
const createDeployment = (): Record<string, Response> => ({
  '/': page(
    '<link href="/_next/static/chunks/a.css"/><link href="/assets/favicon.png"/>' +
      '<script src="/_next/static/chunks/a.js"></script><img src="/assets/hero.webp"/>',
  ),
  '/idioms': page(),
  '/idioms/%E8%8F%A0%E8%98%BF%E9%9B%9E': page(),
  '/about-us': page(),
  '/contribute': page(),
  '/jyutping': { status: 302, headers: { Location: '/jyutping/practice' } },
  '/api/idioms.json': {
    ...page(JSON.stringify([{ fileName: '菠蘿雞' }])),
    headers: { ...page().headers, 'Content-Type': 'application/json' },
  },
  '/api/tally': { status: 405, headers: { Allow: 'POST' } },
  '/robots.txt': {
    status: 200,
    headers: {
      ...page().headers,
      'Content-Type': 'text/plain; charset=utf-8',
    },
  },
  '/sitemap.xml': {
    status: 200,
    headers: { ...page().headers, 'Content-Type': 'application/xml' },
  },
  '/favicon.ico': {
    status: 200,
    headers: {
      'Content-Type': 'image/vnd.microsoft.icon',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
      'Cloudflare-CDN-Cache-Control': 'max-age=2592000',
    },
  },
  '/_next/static/chunks/a.js': {
    status: 200,
    headers: {
      'Content-Type': 'application/javascript',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  },
  '/assets/hero.webp': {
    status: 200,
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
      'Cloudflare-CDN-Cache-Control': 'max-age=2592000',
    },
  },
});

let deployment: Record<string, Response>;
let requests: string[];

beforeEach(() => {
  deployment = createDeployment();
  requests = [];
});

const notFound: Response = {
  status: 404,
  headers: { 'Content-Type': 'text/html; charset=utf-8' },
};

const startServer = async () => {
  const server = http.createServer((request, response) => {
    requests.push(request.url!);
    const { status, headers, body, breaks } =
      deployment[request.url!] ?? notFound;

    if (breaks === 'before the headers') return;
    response.writeHead(status, headers);
    if (!breaks) return void response.end(body);

    response.write('<');
    if (breaks === 'the connection') response.destroy();
  });
  onTestFinished(() => void server.close());
  await new Promise<void>((resolve) => server.listen(0, resolve));

  return `http://localhost:${(server.address() as AddressInfo).port}`;
};

// Runs the test and returns its exit code and what it reported
const run = async (args?: string[], attempts = 1) => {
  const output: string[] = [];
  const collect = (...line: string[]) => void output.push(line.join(' '));
  vi.spyOn(console, 'log').mockImplementation(collect);
  vi.spyOn(console, 'error').mockImplementation(collect);

  const code = await main({
    args: args ?? [await startServer()],
    attempts,
    delay: 10,
    timeout: 200,
  });

  return { code, output: output.join('\n') };
};

it('should pass a deployment that answers as expected', async () => {
  const { code, output } = await run();

  expect(output).toMatch(/^✅ .* answers as expected$/);
  expect(code).toBe(0);
});

it('should check the entry, script and image that the deployment has', async () => {
  await run();

  expect(requests).toEqual(
    expect.arrayContaining([
      '/idioms/%E8%8F%A0%E8%98%BF%E9%9B%9E',
      '/_next/static/chunks/a.js',
      '/assets/hero.webp',
    ]),
  );
});

it.each([
  ['/', 'cache-control', 'public, max-age=0, must-revalidate, s-maxage=0'],
  ['/idioms', 'cloudflare-cdn-cache-control', 'max-age=604800'],
  ['/idioms', 'x-frame-options', 'DENY'],
  [
    '/菠蘿雞',
    'content-type',
    'text/html; charset=utf-8',
    '/idioms/%E8%8F%A0%E8%98%BF%E9%9B%9E',
  ],
  ['/about-us', 'content-type', 'text/html; charset=utf-8'],
  [
    '/contribute',
    'cache-control',
    'public, max-age=0, must-revalidate, s-maxage=0',
  ],
  ['/api/idioms.json', 'cloudflare-cdn-cache-control', 'max-age=604800'],
  ['/robots.txt', 'content-type', 'text/plain; charset=utf-8'],
  ['/robots.txt', 'cloudflare-cdn-cache-control', 'max-age=604800'],
  ['/favicon.ico', 'cloudflare-cdn-cache-control', 'max-age=2592000'],
  ['/sitemap.xml', 'content-type', 'application/xml'],
  ['/sitemap.xml', 'cloudflare-cdn-cache-control', 'max-age=604800'],
  [
    '/_next/static/chunks/a.js',
    'cache-control',
    'public, max-age=31536000, immutable',
  ],
  ['/assets/hero.webp', 'cloudflare-cdn-cache-control', 'max-age=2592000'],
])(
  'should name a wrong header of %s',
  async (name, header, expected, path = name) => {
    const response = deployment[path]!;
    response.headers = Object.fromEntries(
      Object.entries(response.headers).filter(
        ([key]) => key.toLowerCase() !== header,
      ),
    );
    response.headers[header] = 'wrong';

    const { code, output } = await run();

    expect(output).toContain(
      `${name}: expected ${header} "${expected}", got "wrong"`,
    );
    expect(code).toBe(1);
  },
);

it.each([
  [
    '/about-us',
    { ...page(), status: 308, headers: { Location: '/' } },
    'status 200, got 308',
  ],
  ['/idioms', { ...page(), status: 404 }, 'status 200, got 404'],
  ['/idioms/no-such-entry', page(), 'status 404, got 200'],
  [
    '/api/idioms.json',
    page('[]'),
    'content-type "application/json", got "text/html; charset=utf-8"',
  ],
  ['/jyutping', page(), 'status 302, got 200'],
  [
    '/jyutping',
    { status: 302, headers: { Location: '/jyutping/converter' } },
    'location "/jyutping/practice", got "/jyutping/converter"',
  ],
])('should name a wrong answer from %s', async (path, response, message) => {
  deployment[path] = response;
  const { code, output } = await run();

  expect(output).toContain(`${path}: expected ${message}`);
  expect(code).toBe(1);
});

// As when the deploy job has no functions/ folder: Wrangler reports no error
it('should fail a deployment without the Function', async () => {
  delete deployment['/api/tally'];
  const { code, output } = await run();

  expect(output).toContain('/api/tally: expected status 405, got 404');
  expect(code).toBe(1);
});

it.each([
  ['/', page(), ['/: no script to check', '/: no image in /assets/ to check']],
  [
    '/api/idioms.json',
    { ...createDeployment()['/api/idioms.json']!, body: '[]' },
    ['/api/idioms.json: no entry to check'],
  ],
])(
  'should report when %s leaves nothing to check',
  async (path, response, messages) => {
    deployment[path] = response;
    const { code, output } = await run();

    messages.forEach((message) => expect(output).toContain(message));
    expect(code).toBe(1);
  },
);

// Including those of what a page links to, when the page itself has a problem
it('should report every problem, each once', async () => {
  delete deployment['/about-us'];
  deployment['/']!.headers['Cache-Control'] = 'no-store';
  deployment['/_next/static/chunks/a.js']!.headers['Content-Type'] =
    'text/javascript';
  const { output } = await run();
  const problems = output.split('\n').slice(1);

  expect(problems).toHaveLength(6);
  expect(problems).toEqual(
    expect.arrayContaining([
      '   /about-us: expected status 200, got 404',
      '   /about-us: expected cache-control "public, max-age=0, must-revalidate, s-maxage=0", got null',
      '   /about-us: expected cloudflare-cdn-cache-control "max-age=604800", got null',
      '   /about-us: expected x-frame-options "DENY", got null',
      '   /: expected cache-control "public, max-age=0, must-revalidate, s-maxage=0", got "no-store"',
      '   /_next/static/chunks/a.js: expected content-type "application/javascript", got "text/javascript"',
    ]),
  );
});

it('should take a redirect to a full address on the same site', async () => {
  const origin = await startServer();
  deployment['/jyutping']!.headers['Location'] = `${origin}/jyutping/practice`;

  expect((await run([origin])).code).toBe(0);
});

it('should not report what it could not look for', async () => {
  deployment['/'] = { ...page(), status: 503 };
  deployment['/api/idioms.json']!.status = 404;
  const { output } = await run();

  expect(output.split('\n').slice(1).toSorted()).toEqual([
    '   /: expected status 200, got 503',
    '   /api/idioms.json: expected status 200, got 404',
  ]);
});

it.each(['before the headers', 'in the body', 'the connection'] as const)(
  'should try again when an answer breaks off %s',
  async (breaks) => {
    deployment['/about-us']!.breaks = breaks;
    const { code, output } = await run(undefined, 2);

    expect(output).toMatch(/^⏳ .*\n❌ .*\n {3}\/about-us: \w+/);
    expect(code).toBe(1);
  },
);

it('should try again until the deployment answers as expected', async () => {
  const home = deployment['/']!;
  deployment['/'] = { ...home, status: 503 };
  setTimeout(() => (deployment['/'] = home), 50);

  const { code, output } = await run(undefined, 100);

  expect(output).toMatch(/^⏳ .*\n.*✅ .* answers as expected$/s);
  expect(code).toBe(0);
});

it('should give up after the last attempt', async () => {
  deployment['/'] = { ...page(), status: 503 };
  const { code, output } = await run(undefined, 3);

  expect(output.match(/^⏳ .*$/gm)).toEqual([
    '⏳ Not as expected yet, trying again (1/3)',
    '⏳ Not as expected yet, trying again (2/3)',
  ]);
  expect(code).toBe(1);
});

it('should report a deployment that cannot be reached', async () => {
  // A port that nothing listens on any more
  const server = http.createServer();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  await new Promise((resolve) => server.close(resolve));

  const { code, output } = await run([`http://127.0.0.1:${port}`]);

  expect(output).toContain('/: fetch failed (ECONNREFUSED)');
  expect(code).toBe(1);
});

it.each([[[]], [['abc123.cantonese-md.pages.dev']], [['localhost:4000']]])(
  'should ask for an address when given %j',
  async (args) => {
    const { code, output } = await run(args);

    expect(output).toMatch(/^❌ Give the address of a deployment/);
    expect(code).toBe(1);
  },
);

it.each([
  'https://cantonese.md',
  'https://www.cantonese.md/idioms',
  'https://cantonese.md./',
])('should never request %s', async (address) => {
  const fetchSpy = vi.spyOn(globalThis, 'fetch');
  const { code, output } = await run([address]);

  expect(output).toMatch(/never cantonese\.md$/);
  expect(fetchSpy).not.toHaveBeenCalled();
  expect(code).toBe(1);
});

// CI runs it with Node.js alone, before installing anything, so it must not
// need the @/ alias or a package
it('should run with Node.js alone, as CI runs it', () => {
  const { status, stderr } = spawnSync(
    process.execPath,
    ['--run', 'test:deployment'],
    { encoding: 'utf8' },
  );

  expect(stderr).toContain('Give the address of a deployment');
  expect(status).toBe(1);
});
