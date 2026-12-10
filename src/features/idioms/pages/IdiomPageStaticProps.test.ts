// @vitest-environment node

import { describe, expect, it, vi } from 'vitest';
import { createTestIdiomEntries } from '@/testing/mocks/idiomEntries';
import { getIdiomPageStaticProps } from './IdiomPageStaticProps';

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

const getEntryPage = (fileName: string) =>
  getIdiomPageStaticProps({ params: { fileName } });

describe('entry page', () => {
  it('should suggest other entries and leave out a draft', () => {
    createSite();

    expect(getEntryPage('甲')).toEqual({
      props: {
        entry: expect.objectContaining({ fileName: '甲' }),
        suggestions: [expect.objectContaining({ fileName: '乙' })],
      },
    });
  });

  it('should throw for the draft itself', () => {
    createSite();
    expect(() => getEntryPage('草稿')).toThrow('The article is empty');
  });

  it('should not be found for an unknown entry', () => {
    createSite();
    expect(getEntryPage('丙')).toEqual({ notFound: true });
  });
});
