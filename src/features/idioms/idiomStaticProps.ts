// Server only

import type { GetStaticPaths, GetStaticProps } from 'next';
import { getPage, getSuggestions } from '@/features/entries/entrySelection';
import { defaultListAddress } from '@/features/entries/listAddress';
import { idiomEntries } from '@/features/idioms/idiomEntries';
import type { Idiom, IdiomEntry } from '@/features/idioms/idiomSchema';

export type IdiomListPageProps = {
  firstPage: Idiom[];
  entryCount: number;
};

export type IdiomPageProps = {
  entry: IdiomEntry;
  suggestions: Idiom[];
};

type IdiomPagePathParams = { fileName: string };

// An idiom with problems only breaks its own page, so other pages leave it out.
// It cannot be left out of a build, because `gen:api` and its own page both fail.
export const listValidIdioms = () => idiomEntries.list({ skipInvalid: true });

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
  paths: idiomEntries.fileNames().map((fileName) => ({ params: { fileName } })),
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

  const entry = idiomEntries.get(fileName);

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
