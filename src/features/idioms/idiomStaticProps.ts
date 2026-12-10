// Server only

import type { GetStaticPaths, GetStaticProps } from 'next';
import type { Entry, EntrySummary } from '@/configurations/types';
import { entries } from '@/lib/entries';
import { getPage, getSuggestions } from '@/lib/entrySelection';
import { defaultListAddress } from '@/lib/listAddress';

export type IdiomListPageProps = {
  firstPage: EntrySummary<'idioms'>[];
  entryCount: number;
};

export type IdiomPageProps = {
  entry: Entry<'idioms'>;
  suggestions: EntrySummary<'idioms'>[];
};

type IdiomPagePathParams = { fileName: string };

// An idiom with problems only breaks its own page, so other pages leave it out.
// It cannot be left out of a build, because `gen:api` and its own page both fail.
export const listValidIdioms = () =>
  entries.list('idioms', { skipInvalid: true });

export const getIdiomListStaticProps: GetStaticProps<
  IdiomListPageProps
> = () => {
  const summaries = listValidIdioms();

  return {
    props: {
      // What the list shows until the browser reads the address
      firstPage: getPage(summaries, defaultListAddress),
      entryCount: summaries.length,
    },
  };
};

export const getIdiomStaticPaths: GetStaticPaths<IdiomPagePathParams> = () => ({
  paths: entries
    .fileNames('idioms')
    .map((fileName) => ({ params: { fileName } })),
  fallback: false,
});

export const getIdiomStaticProps: GetStaticProps<
  IdiomPageProps,
  IdiomPagePathParams
> = ({ params }) => {
  const fileName = params?.fileName;

  if (!fileName) {
    return { notFound: true };
  }

  const entry = entries.get('idioms', fileName);

  if (!entry) {
    return { notFound: true };
  }

  return {
    props: {
      entry,
      suggestions: getSuggestions(listValidIdioms(), fileName),
    },
  };
};
