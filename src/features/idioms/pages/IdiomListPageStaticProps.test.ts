// @vitest-environment node

import { describe, expect, it, vi } from 'vitest';
import { createTestIdiomEntries } from '@/testing/mocks/idiomEntries';
import { getIdiomListPageStaticProps } from './IdiomListPageStaticProps';

const site = vi.hoisted(() => ({ entries: undefined as unknown }));

vi.mock(
  import('@/features/idioms/lib/idiomEntries'),
  async (importOriginal) => ({
    ...(await importOriginal()),
    get idiomEntries() {
      return site.entries as ReturnType<
        typeof createTestIdiomEntries
      >['entries'];
    },
  }),
);

describe('list page', () => {
  it('should hold the newest 8 entries, the count and the index of every entry, and leave out a draft', () => {
    const names = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
    site.entries = createTestIdiomEntries({
      ...Object.fromEntries(
        names.map((name) => [
          `甲${name}`,
          { createdAt: `2026-01-0${name}T00:00:00.000Z` },
        ]),
      ),
      草稿: { content: '', createdAt: '2026-02-01T00:00:00.000Z' },
    }).entries;

    expect(getIdiomListPageStaticProps({})).toEqual({
      props: {
        firstPage: names
          .toReversed()
          .slice(0, 8)
          .map((name) => expect.objectContaining({ fileName: `甲${name}` })),
        entryCount: 9,
        idiomIndex: [
          {
            letter: 'J',
            idioms: names.map((name) =>
              expect.objectContaining({ fileName: `甲${name}` }),
            ),
          },
        ],
      },
    });
  });
});
