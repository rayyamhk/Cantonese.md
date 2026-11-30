import type { ContentType } from '@/configurations/registry';
import type { EntrySummary } from '@/configurations/types';

export const fetchEntrySummaries = async <T extends ContentType>(
  contentType: T,
) => {
  try {
    const response = await fetch(`/api/${contentType}.json`);
    if (!response.ok) {
      throw new Error(`Failed to fetch ${contentType} entry summaries`);
    }
    // We can safely cast because the api is generated in build time with thorough testing.
    return response.json() as Promise<EntrySummary<T>[]>;
  } catch (error) {
    throw error instanceof Error
      ? error
      : new Error('Unknown error occurred while fetching entry summaries', {
          cause: error,
        });
  }
};

export type TrieNode = {
  j?: string;
  [key: string]: TrieNode | string | undefined;
};

export const fetchDictionary = async () => {
  try {
    const response = await fetch('/api/dictionary.json');
    if (!response.ok) {
      throw new Error('Failed to fetch dictionary');
    }
    // We can safely cast because the api is generated in build time with thorough testing.
    return response.json() as Promise<TrieNode>;
  } catch (error) {
    throw error instanceof Error
      ? error
      : new Error('Unknown error occurred while fetching dictionary', {
          cause: error,
        });
  }
};
