// @vitest-environment node

import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, it, onTestFinished } from 'vitest';

it('should refuse a request to another site', async () => {
  await expect(fetch('https://example.invalid/')).rejects.toThrow(
    'A test requested example.invalid',
  );
});

it('should let a request to a local server through', async () => {
  const server = http.createServer((_, response) => response.end('local'));
  onTestFinished(() => void server.close());
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const { port } = server.address() as AddressInfo;

  const response = await fetch(`http://localhost:${port}/`);
  expect(await response.text()).toBe('local');
});
