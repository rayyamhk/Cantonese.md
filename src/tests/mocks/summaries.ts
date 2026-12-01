import type { EntrySummary } from '@/configurations/types';

export const createSummary = (
  fileName: string,
  overrides: Partial<EntrySummary<'idioms'>> = {},
): EntrySummary<'idioms'> => ({
  id: fileName,
  term: fileName,
  termJyutping: 'jat1',
  answer: '答案',
  answerJyutping: 'daap3 on3',
  explanation: '解釋',
  contributors: [{ login: 'alice' }],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  searchText: fileName,
  searchJyutping: 'jat1',
  fileName,
  contentType: 'idioms',
  ...overrides,
});

// Named 001, 002, ... from newest to oldest
export const createSummaries = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    createSummary(String(index + 1).padStart(3, '0')),
  );
