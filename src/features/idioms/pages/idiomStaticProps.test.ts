// @vitest-environment node

import { describe, expect, it, vi } from 'vitest';
import { createTestEntries } from '@/testing/mocks/entries';
import {
  getIdiomListStaticProps,
  getIdiomStaticProps,
} from './idiomStaticProps';

const site = vi.hoisted(() => ({ entries: undefined as unknown }));

vi.mock(
  import('@/features/idioms/lib/idiomEntries'),
  async (importOriginal) => ({
    ...(await importOriginal()),
    get idiomEntries() {
      return site.entries as ReturnType<typeof createTestEntries>['entries'];
    },
  }),
);

const createSite = () => {
  site.entries = createTestEntries({
    甲: { createdAt: '2026-01-03T00:00:00.000Z' },
    乙: { createdAt: '2026-01-02T00:00:00.000Z' },
    草稿: { content: '', createdAt: '2026-01-01T00:00:00.000Z' },
  }).entries;
};

const getEntryPage = (fileName: string) =>
  getIdiomStaticProps({ params: { fileName } });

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

describe('list page', () => {
  it('should hold the newest 8 entries and the count, and leave out a draft', () => {
    const names = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
    site.entries = createTestEntries({
      ...Object.fromEntries(
        names.map((name) => [
          `甲${name}`,
          { createdAt: `2026-01-0${name}T00:00:00.000Z` },
        ]),
      ),
      草稿: { content: '', createdAt: '2026-02-01T00:00:00.000Z' },
    }).entries;

    expect(getIdiomListStaticProps({})).toEqual({
      props: {
        firstPage: names
          .toReversed()
          .slice(0, 8)
          .map((name) => expect.objectContaining({ fileName: `甲${name}` })),
        entryCount: 9,
      },
    });
  });
});
