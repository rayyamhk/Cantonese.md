// Server only

import type { GetStaticPaths, GetStaticProps } from 'next';
import { idiomEntries } from '@/features/idioms/lib/idiomEntries';
import type { IdiomEntry } from '@/features/idioms/lib/idiomSchema';

export type IdiomPageProps = {
  entry: IdiomEntry;
};

type IdiomPagePathParams = { fileName: string };

export const getIdiomPageStaticPaths: GetStaticPaths<
  IdiomPagePathParams
> = () => ({
  paths: idiomEntries.fileNames().map((fileName) => ({ params: { fileName } })),
  fallback: false,
});

export const getIdiomPageStaticProps: GetStaticProps<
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

  return { props: { entry } };
};
