// @vitest-environment node

import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { beforeEach, expect, it, vi } from 'vitest';

vi.mock('node:child_process', () => ({
  execFileSync: vi.fn().mockImplementation(() => {
    return `COMMIT_START|Bob|2026-04-20T12:34:56+00:00

src/contents/idioms/啞仔食黃蓮.md
COMMIT_START|Alice|2026-04-15T12:34:56+00:00

src/contents/idioms/賣魚佬沖涼.md
COMMIT_START|Bob|2026-04-01T12:34:56+00:00

src/contents/idioms/啞仔食黃蓮.md
src/contents/idioms/賣魚佬沖涼.md
`;
  }),
}));

let getEntryHistory: typeof import('@/lib/entryHistory').getEntryHistory;

// Start each test with a module that has not read the history yet
beforeEach(async () => {
  vi.resetModules();
  ({ getEntryHistory } = await import('@/lib/entryHistory'));
});

const getHistory = (fileName: string) =>
  getEntryHistory(
    path.join(process.cwd(), 'src', 'contents', 'idioms', `${fileName}.md`),
  );

it('should collect contributors and dates from the Git history', () => {
  expect(getHistory('啞仔食黃蓮')).toEqual({
    contributors: ['Bob'],
    createdAt: '2026-04-01T12:34:56+00:00',
    updatedAt: '2026-04-20T12:34:56+00:00',
  });
  expect(getHistory('賣魚佬沖涼')).toEqual({
    contributors: ['Alice', 'Bob'],
    createdAt: '2026-04-01T12:34:56+00:00',
    updatedAt: '2026-04-15T12:34:56+00:00',
  });
});

it('should fall back for a file that is not committed yet', () => {
  expect(getHistory('菠蘿雞').contributors).toEqual(['Development']);
});

it('should read the Git history once', () => {
  getHistory('啞仔食黃蓮');
  getHistory('賣魚佬沖涼');
  expect(execFileSync).toHaveBeenCalledOnce();
});
