// @vitest-environment node

import { describe, expect, it, vi } from 'vitest';
import { createTestIdiomEntries } from '@/testing/mocks/idiomEntries';
import { getHomePageStaticProps } from './HomePageStaticProps';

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

const createSite = () => {
  site.entries = createTestIdiomEntries({
    甲: { createdAt: '2026-01-03T00:00:00.000Z' },
    乙: { createdAt: '2026-01-02T00:00:00.000Z' },
    草稿: { content: '', createdAt: '2026-01-01T00:00:00.000Z' },
  }).entries;
};

describe('home page', () => {
  it('should suggest the newest entries and leave out a draft', () => {
    createSite();

    expect(getHomePageStaticProps({})).toEqual({
      props: {
        suggestions: [
          expect.objectContaining({ fileName: '甲' }),
          expect.objectContaining({ fileName: '乙' }),
        ],
      },
    });
  });
});
