import type { Idiom } from '@/features/idioms/lib/idiomSchema';

export const createTestIdiom = (
  fileName: string,
  overrides: Partial<Idiom> = {},
): Idiom => ({
  id: fileName,
  term: fileName,
  termJyutping: 'jat1',
  answer: '答案',
  answerJyutping: 'daap3 on3',
  explanation: '解釋',
  contributors: [{ login: 'alice' }],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  fileName,
  ...overrides,
});

// Named 001, 002, ... from newest to oldest
export const createTestIdioms = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    createTestIdiom(String(index + 1).padStart(3, '0')),
  );
