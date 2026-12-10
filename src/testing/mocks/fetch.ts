import fs from 'node:fs';
import path from 'node:path';
import { vi } from 'vitest';
import type { Idiom } from '@/features/idioms/lib/idiomSchema';

const FIXTURES_DIR = path.resolve(__dirname, './api');

const loadFixture = (name: string): Idiom[] => {
  const filePath = path.join(FIXTURES_DIR, `${name}.json`);
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw);
};

export const fixtures = {
  idioms: loadFixture('idioms'),
} as const;

type FetchMockConfig =
  | { scenario: 'success'; summaries?: Idiom[] }
  | { scenario: 'loading' }
  | { scenario: 'error'; status?: number; message?: string }
  | { scenario: 'network-error'; message?: string }
  | { scenario: 'empty' };

export const setupFetchMock = (config: FetchMockConfig) => {
  globalThis.fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockImplementation((input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();

      switch (config.scenario) {
        case 'loading':
          // Never-resolving promise keeps isLoading true
          return new Promise(() => {});

        case 'network-error':
          return Promise.reject(new Error(config.message ?? 'Network Error'));

        case 'error': {
          return Promise.resolve(
            new Response(config.message ?? 'Server error', {
              status: config.status ?? 500,
              headers: { 'Content-Type': 'text/plain' },
            }),
          );
        }

        case 'empty':
          return Promise.resolve(
            new Response(JSON.stringify([]), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }),
          );

        case 'success':
          return Promise.resolve(
            new Response(
              JSON.stringify(config.summaries ?? resolveFixtureForUrl(url)),
              {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
              },
            ),
          );

        default:
          throw new Error(
            `Unhandled fetch mock scenario: ${JSON.stringify(config)}`,
          );
      }
    });
};

const resolveFixtureForUrl = (url: string): Idiom[] => {
  for (const [name, data] of Object.entries(fixtures)) {
    if (url.includes(`/api/${name}.json`)) {
      return data;
    }
  }
  return [];
};
