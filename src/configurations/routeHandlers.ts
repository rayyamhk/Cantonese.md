// Server only

import type { GetStaticPaths, GetStaticProps } from 'next';
import { entries } from '@/lib/entries';
import { getPage, getSuggestions } from '@/lib/entrySelection';
import { defaultListAddress } from '@/lib/listAddress';
import type { ContentType } from './registry';
import type { Entry, EntrySummary } from './types';

// Each content type has its own pages, which take these handlers for their type
type DetailPagePathParams = { fileName: string };

export type DetailPageProps<T extends ContentType = ContentType> = {
  entry: Entry<T>;
  suggestions: EntrySummary<T>[];
};

export type HomePageProps = {
  suggestions: EntrySummary<'idioms'>[];
};

export type ListPageProps<T extends ContentType = ContentType> = {
  firstPage: EntrySummary<T>[];
  entryCount: number;
};

type RouterHandlers = {
  getHomePageStaticProps: GetStaticProps<HomePageProps>;
  getListPageStaticProps: <T extends ContentType>(
    contentType: T,
  ) => GetStaticProps<ListPageProps<T>>;
  getDetailPageStaticPaths: (
    contentType: ContentType,
  ) => GetStaticPaths<DetailPagePathParams>;
  getDetailPageStaticProps: <T extends ContentType>(
    contentType: T,
  ) => GetStaticProps<DetailPageProps<T>, DetailPagePathParams>;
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
  getListPageStaticProps: (contentType) => () => {
    const summaries = listValidEntries(contentType);

    return {
      props: {
        // What the list shows until the browser reads the address
        firstPage: getPage(summaries, defaultListAddress),
        entryCount: summaries.length,
      },
    };
  },
  getDetailPageStaticPaths: (contentType) => () => ({
    paths: entries
      .fileNames(contentType)
      .map((fileName) => ({ params: { fileName } })),
    fallback: false,
  }),
  getDetailPageStaticProps:
    (contentType) =>
    ({ params }) => {
      const fileName = params?.fileName;

      if (!fileName) {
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
