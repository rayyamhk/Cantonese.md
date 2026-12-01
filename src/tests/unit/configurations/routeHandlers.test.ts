// @vitest-environment node

import { describe, expect, it, vi } from 'vitest';
import { routeHandlers } from '@/configurations/routeHandlers';
import type { Entries } from '@/lib/entries';
import { createTestEntries } from '../mocks/entries';

const site = vi.hoisted(() => ({ entries: undefined as unknown }));

vi.mock(import('@/lib/entries'), async (importOriginal) => ({
  ...(await importOriginal()),
  get entries() {
    return site.entries as Entries;
  },
}));

const createSite = () => {
  site.entries = createTestEntries({
    甲: { createdAt: '2026-01-03T00:00:00.000Z' },
    乙: { createdAt: '2026-01-02T00:00:00.000Z' },
    草稿: { content: '', createdAt: '2026-01-01T00:00:00.000Z' },
  }).entries;
};

const getEntryPage = (fileName: string) =>
  routeHandlers.getDetailPageStaticProps({
    params: { contentType: 'idioms', fileName },
  });

describe('home page', () => {
  it('should suggest the newest entries and leave out a draft', () => {
    createSite();

    expect(routeHandlers.getHomePageStaticProps({})).toEqual({
      props: {
        suggestions: [
          expect.objectContaining({ fileName: '甲' }),
          expect.objectContaining({ fileName: '乙' }),
        ],
      },
    });
  });
});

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

    expect(
      routeHandlers.getListPageStaticProps({
        params: { contentType: 'idioms' },
      }),
    ).toEqual({
      props: {
        contentType: 'idioms',
        firstPage: names
          .toReversed()
          .slice(0, 8)
          .map((name) => expect.objectContaining({ fileName: `甲${name}` })),
        entryCount: 9,
      },
    });
  });
});
