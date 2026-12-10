// @vitest-environment node

import { spawnSync } from 'node:child_process';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { beforeEach, expect, it, onTestFinished, vi } from 'vitest';
import { main } from './test-production';

type Answer = { status?: number; body: string; hangs?: boolean };

const entryPath = '/idioms/%E8%8F%A0%E8%98%BF%E9%9B%9E';

const page = (buildId: string) =>
  `<script id="__NEXT_DATA__" type="application/json">{"page":"/","buildId":"${buildId}"}</script>`;

// What a site answers when every page has this build
const createSite = (buildId: string): Record<string, Answer> => ({
  '/': { body: page(buildId) },
  '/idioms': { body: page(buildId) },
  [entryPath]: { body: page(buildId) },
  '/api/idioms.json': {
    body: JSON.stringify([{ fileName: '菠蘿雞' }]),
  },
});

let deployment: Record<string, Answer>;
let production: Record<string, Answer>;
let requests: string[];

beforeEach(() => {
  deployment = createSite('new');
  production = createSite('new');
  requests = [];
  vi.spyOn(globalThis, 'fetch');
});

const startServer = async (
  name: string,
  site: () => Record<string, Answer>,
) => {
  const server = http.createServer((request, response) => {
    requests.push(`${name} ${request.url}`);
    const {
      status = 200,
      body,
      hangs,
    } = site()[request.url!] ?? {
      status: 404,
      body: 'not found',
    };
    if (!hangs) response.writeHead(status).end(body);
  });
  onTestFinished(() => void server.close());
  await new Promise<void>((resolve) => server.listen(0, resolve));

  return `http://localhost:${(server.address() as AddressInfo).port}`;
};

// Runs the check and returns its exit code and what it reported
const run = async ({
  args,
  attempts = 1,
  delay = 10,
}: { args?: string[]; attempts?: number; delay?: number } = {}) => {
  const output: string[] = [];
  const collect = (...line: string[]) => void output.push(line.join(' '));
  vi.spyOn(console, 'log').mockImplementation(collect);
  vi.spyOn(console, 'error').mockImplementation(collect);

  const code = await main({
    args: args ?? [
      await startServer('deployment', () => deployment),
      await startServer('production', () => production),
    ],
    attempts,
    delay,
    timeout: 200,
  });

  return { code, output: output.join('\n') };
};

it('should pass when production serves the build of the deployment', async () => {
  const { code, output } = await run();

  expect(output).toMatch(/^✅ .* serves build new$/);
  expect(code).toBe(0);
});

it('should compare the home page, the list page and an entry page', async () => {
  await run();

  expect(
    requests.filter((request) => request.startsWith('production')),
  ).toEqual(
    expect.arrayContaining([
      'production /',
      'production /idioms',
      `production ${entryPath}`,
    ]),
  );
  expect(requests).toHaveLength(5);
});

it.each(['/', '/idioms', entryPath])(
  'should name an old version of %s and both build ids',
  async (path) => {
    production[path] = { body: page('old') };
    const { code, output } = await run();

    expect(output).toContain(
      `${decodeURI(path)}: serves build old instead of new`,
    );
    expect(output).toMatch(/still serves an old version/);
    expect(output).not.toMatch(/could not check/);
    expect(code).toBe(1);
  },
);

it.each([
  ['a refused request', { status: 403, body: 'Forbidden' }, 'status 403'],
  ['an error', { status: 503, body: 'Unavailable' }, 'status 503'],
  ['a page without a build id', { body: 'Just a moment...' }, 'no build id'],
  [
    'no answer',
    { body: '', hangs: true },
    'The operation was aborted due to timeout',
  ],
])('should report %s as could not check', async (_, answer, reason) => {
  production['/idioms'] = answer;
  const { code, output } = await run();

  expect(output).toContain(`/idioms: could not check (${reason})`);
  expect(output).not.toMatch(/old version/);
  expect(code).toBe(1);
});

it('should report a production that cannot be reached', async () => {
  // A port that nothing listens on any more
  const server = http.createServer();
  await new Promise<void>((resolve) => server.listen(0, 'localhost', resolve));
  const { port } = server.address() as AddressInfo;
  await new Promise((resolve) => server.close(resolve));

  const deploymentUrl = await startServer('deployment', () => deployment);
  const { code, output } = await run({
    args: [deploymentUrl, `http://localhost:${port}`],
  });

  expect(output).toContain('/: could not check (fetch failed, ECONNREFUSED)');
  expect(code).toBe(1);
});

it('should report both kinds of problem together', async () => {
  production['/'] = { body: page('old') };
  production['/idioms'] = { status: 403, body: 'Forbidden' };
  const { output } = await run();

  expect(output).toContain('/: serves build old instead of new');
  expect(output).toContain('/idioms: could not check (status 403)');
});

it('should try again until production serves the new version', async () => {
  production['/'] = { body: page('old') };
  setTimeout(() => (production['/'] = { body: page('new') }), 50);

  const { code, output } = await run({ attempts: 100 });

  expect(output).toMatch(/^⏳ .*\n.*✅ .* serves build new$/s);
  expect(code).toBe(0);
});

it('should give up after the last attempt', async () => {
  production['/'] = { body: page('old') };
  const { code, output } = await run({ attempts: 3 });

  expect(output.match(/^⏳ .*$/gm)).toEqual([
    '⏳ Not as expected yet, trying again (1/3)',
    '⏳ Not as expected yet, trying again (2/3)',
  ]);
  expect(code).toBe(1);
});

it('should wait between attempts', async () => {
  production['/'] = { body: page('old') };
  const start = Date.now();
  await run({ attempts: 2, delay: 300 });

  expect(Date.now() - start).toBeGreaterThanOrEqual(300);
});

it.each([
  ['/', { status: 404, body: 'not found' }],
  ['/', { body: 'no build id here' }],
  ['/api/idioms.json', { body: '[]' }],
])(
  'should not compare anything when the deployment answers %s with %j',
  async (path, answer) => {
    deployment[path] = answer;
    const { code, output } = await run();

    expect(output).toMatch(/^❌ Could not read the deployment/);
    expect(requests.some((request) => request.startsWith('production'))).toBe(
      false,
    );
    expect(code).toBe(1);
  },
);

it.each([[[]], [['localhost:4000']]])(
  'should ask for the address of the deployment when given %j',
  async (args) => {
    const { code, output } = await run({ args });

    expect(output).toMatch(/^❌ Give the address of the deployment/);
    expect(code).toBe(1);
  },
);

it.each([
  'https://cantonese.md',
  'https://www.cantonese.md/idioms',
  'https://cantonese.md./',
])('should refuse %s as the deployment', async (address) => {
  const { code, output } = await run({ args: [address] });

  expect(output).toMatch(/^❌ Give the address of the deployment/);
  expect(fetch).not.toHaveBeenCalled();
  expect(code).toBe(1);
});

it.each(['', 'localhost:4712'])(
  'should refuse %j as the production address',
  async (production) => {
    const deploymentUrl = await startServer('deployment', () => deployment);
    const { code, output } = await run({ args: [deploymentUrl, production] });

    expect(output).toMatch(/^❌ Give a production address/);
    expect(code).toBe(1);
  },
);

// CI runs it with Node.js alone, before installing anything, so it must not
// need the @/ alias or a package
it('should run with Node.js alone, as CI runs it', () => {
  const { status, stderr } = spawnSync(
    process.execPath,
    ['--run', 'test:production'],
    { encoding: 'utf8' },
  );

  expect(stderr).toContain('Give the address of the deployment');
  expect(status).toBe(1);
});
