// @vitest-environment node

import fs from 'node:fs';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { createTemporaryDirectory } from '@/testing/mocks/idiomEntries';
import { createSiteServer, main } from './serve';

const files = {
  'index.html': 'home',
  'idioms.html': 'list',
  'idioms/菠蘿雞.html': 'entry',
  'moved.html': 'moved',
  '404.html': 'not found',
  'robots.txt': 'robots',
  'logo.svg': '<svg/>',
  'api/idioms.json': '[]',
  '_next/static/main.js': 'script',
  _redirects:
    '# A comment\n/old /idioms 302\n/old/ /idioms 302\n/moved / 302\n',
};

let directory: string;

beforeEach(() => {
  directory = path.join(createTemporaryDirectory(), 'out');

  Object.entries(files).forEach(([file, content]) => {
    const filePath = path.join(directory, file);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content);
  });
});

const get = async (address: string) => {
  const server = createSiteServer(directory);
  onTestFinished(() => void server.close());
  await new Promise<void>((resolve) => server.listen(0, resolve));

  const { port } = server.address() as AddressInfo;
  const response = await fetch(`http://localhost:${port}${address}`, {
    redirect: 'manual',
  });

  return {
    status: response.status,
    type: response.headers.get('content-type'),
    location: response.headers.get('location'),
    body: await response.text(),
  };
};

describe('answers, like Cloudflare does', () => {
  it.each([
    ['/', 'home'],
    ['/idioms', 'list'],
    ['/idioms?page=2', 'list'],
    ['/idioms/%E8%8F%A0%E8%98%BF%E9%9B%9E', 'entry'],
  ])('%s with its page', async (address, body) => {
    expect(await get(address)).toMatchObject({
      status: 200,
      type: 'text/html; charset=utf-8',
      body,
    });
  });

  it.each([
    ['/robots.txt', 'text/plain; charset=utf-8', 'robots'],
    ['/api/idioms.json', 'application/json', '[]'],
    ['/logo.svg', 'image/svg+xml', '<svg/>'],
    ['/_next/static/main.js', 'text/javascript', 'script'],
  ])('%s with its file', async (address, type, body) => {
    expect(await get(address)).toMatchObject({ status: 200, type, body });
  });

  it.each([
    ['/idioms/', '/idioms'],
    ['/idioms.html', '/idioms'],
    ['/idioms/?page=2', '/idioms?page=2'],
    ['/index', '/'],
    ['/index.html', '/'],
    [
      '/idioms/%E8%8F%A0%E8%98%BF%E9%9B%9E.html',
      '/idioms/%E8%8F%A0%E8%98%BF%E9%9B%9E',
    ],
  ])('%s by redirecting to %s', async (address, location) => {
    expect(await get(address)).toMatchObject({ status: 308, location });
  });

  it.each([
    '/nothing',
    '/nothing/',
    '/nothing.html',
    '/idioms/nothing',
    '/api',
    '/api/',
    '/%E8%8F',
    '/%00',
    '/..%2Fsecret.txt',
    '/%2E%2E%2Fsecret',
  ])('%s with the 404 page', async (address) => {
    fs.writeFileSync(path.join(directory, '..', 'secret.txt'), 'secret');
    fs.writeFileSync(path.join(directory, '..', 'secret.html'), 'secret');

    expect(await get(address)).toMatchObject({
      status: 404,
      type: 'text/html; charset=utf-8',
      body: 'not found',
    });
  });
});

describe('_redirects', () => {
  it.each([
    ['/old', '/idioms'],
    ['/old/', '/idioms'],
    ['/old?page=2', '/idioms'],
  ])('%s by sending to %s, as it says', async (address, location) => {
    expect(await get(address)).toMatchObject({ status: 302, location });
  });

  // Like Cloudflare, before looking for a file
  it('should send an address on, even with a page there', async () => {
    expect(await get('/moved')).toMatchObject({
      status: 302,
      location: '/',
    });
  });

  it('should answer as usual without it', async () => {
    fs.rmSync(path.join(directory, '_redirects'));

    expect(await get('/old')).toMatchObject({ status: 404 });
  });
});

it('should keep answering when the 404 page is missing', async () => {
  fs.rmSync(path.join(directory, '404.html'));

  expect(await get('/nothing')).toMatchObject({ status: 404, body: '' });
});

describe('main', () => {
  it('should fail when there is no built site', () => {
    const error = vi.spyOn(console, 'error').mockReturnValue();
    onTestFinished(() => error.mockRestore());

    expect(main({ directory: createTemporaryDirectory() })).toBe(1);
    expect(error).toHaveBeenCalledWith(
      '❌ There is no built site in out/. Run `pnpm build` first.',
    );
  });
});
