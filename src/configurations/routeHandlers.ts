// Server only

import type { GetStaticPaths, GetStaticProps } from 'next';
import { entries } from '@/lib/entries';
import { getPage, getSuggestions } from '@/lib/entrySelection';
import { contentTypes, type ContentType } from './registry';
import type { Entry, EntrySummary } from './types';

type DetailPagePathParams = { contentType: ContentType; fileName: string };

type ListPagePathParams = { contentType: ContentType };

export type DetailPageProps<T extends ContentType = ContentType> = {
  entry: Entry<T>;
  suggestions: EntrySummary<T>[];
};

export type HomePageProps = {
  suggestions: EntrySummary<'idioms'>[];
};

export type ListPageProps<T extends ContentType = ContentType> = {
  contentType: T;
  firstPage: EntrySummary<T>[];
  entryCount: number;
};

type RouterHandlers = {
  getHomePageStaticProps: GetStaticProps<HomePageProps>;
  getListPageStaticPaths: GetStaticPaths<ListPagePathParams>;
  getListPageStaticProps: GetStaticProps<ListPageProps, ListPagePathParams>;
  getDetailPageStaticPaths: GetStaticPaths<DetailPagePathParams>;
  getDetailPageStaticProps: GetStaticProps<
    DetailPageProps,
    DetailPagePathParams
  >;
};

// An entry with problems only breaks its own page, so other pages leave it out.
// It cannot be left out of a build, because `gen:api` and its own page both fail.
const listValidEntries = <T extends ContentType>(contentType: T) =>
  entries.list(contentType, { skipInvalid: true });

export const routeHandlers: RouterHandlers = {
  getHomePageStaticProps: () => ({
    props: {
      suggestions: getSuggestions(listValidEntries('idioms')),
    },
  }),
  getListPageStaticPaths: () => {
    return {
      paths: contentTypes.map((contentType) => ({
        params: { contentType },
      })),
      fallback: false,
    };
  },
  getListPageStaticProps: ({ params }) => {
    const contentType = params?.contentType;

    if (!contentType || !contentTypes.includes(contentType)) {
      return { notFound: true };
    }

    const summaries = listValidEntries(contentType);

    return {
      props: {
        contentType,
        firstPage: getPage(summaries, { order: 'newest', page: 1 }),
        entryCount: summaries.length,
      },
    };
  },
  getDetailPageStaticPaths: () => {
    return {
      paths: contentTypes.flatMap((contentType) =>
        entries.fileNames(contentType).map((fileName) => ({
          params: { contentType, fileName },
        })),
      ),
      fallback: false,
    };
  },
  getDetailPageStaticProps: ({ params }) => {
    const contentType = params?.contentType;
    const fileName = params?.fileName;

    if (!contentType || !fileName || !contentTypes.includes(contentType)) {
      return { notFound: true };
    }

    const entry = entries.get(contentType, fileName);

    if (!entry) {
      return { notFound: true };
    }

    return {
      props: {
        entry,
        suggestions: getSuggestions(listValidEntries(contentType), fileName),
      },
    };
  },
};
