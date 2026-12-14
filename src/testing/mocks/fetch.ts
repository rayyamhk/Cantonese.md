import { vi } from 'vitest';
import type { Idiom } from '@/features/idioms/lib/idiomSchema';
import type { SyllableDictionary } from '@/features/jyutping/lib/syllables';
import { dataAddresses } from '@/lib/addresses';

const defaultSyllables: SyllableDictionary = {
  jat1: { shown: '一', characters: '一' },
  ji6: { shown: '二', characters: '二' },
  saam1: { shown: '三', characters: '三' },
};

type FetchMockConfig =
  | { scenario: 'success'; summaries: Idiom[] }
  | { scenario: 'loading' }
  | { scenario: 'error'; status?: number; message?: string }
  | { scenario: 'network-error'; message?: string }
  | { scenario: 'empty' };

export const setupFetchMock = (config: FetchMockConfig) => {
  globalThis.fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockImplementation((input) => {
      const url = input instanceof Request ? input.url : String(input);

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

        case 'empty': {
          const data =
            url === dataAddresses.syllables
              ? {}
              : url === dataAddresses.idiomSummaries
                ? []
                : undefined;
          if (data === undefined) {
            throw new Error(`Unhandled fetch mock URL: ${url}`);
          }
          return Promise.resolve(
            new Response(JSON.stringify(data), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }),
          );
        }

        case 'success': {
          const data =
            url === dataAddresses.syllables
              ? defaultSyllables
              : url === dataAddresses.idiomSummaries
                ? config.summaries
                : undefined;
          if (data === undefined) {
            throw new Error(`Unhandled fetch mock URL: ${url}`);
          }
          return Promise.resolve(
            new Response(JSON.stringify(data), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }),
          );
        }

        default:
          throw new Error(
            `Unhandled fetch mock scenario: ${JSON.stringify(config)}`,
          );
      }
    });
};
