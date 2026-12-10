import { vi } from 'vitest';
import type { Idiom } from '@/features/idioms/lib/idiomSchema';

type FetchMockConfig =
  | { scenario: 'success'; summaries: Idiom[] }
  | { scenario: 'loading' }
  | { scenario: 'error'; status?: number; message?: string }
  | { scenario: 'network-error'; message?: string }
  | { scenario: 'empty' };

export const setupFetchMock = (config: FetchMockConfig) => {
  globalThis.fetch = vi.fn<typeof globalThis.fetch>().mockImplementation(() => {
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
          new Response(JSON.stringify(config.summaries), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );

      default:
        throw new Error(
          `Unhandled fetch mock scenario: ${JSON.stringify(config)}`,
        );
    }
  });
};
