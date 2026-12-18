// Server only

import type { GetStaticProps } from 'next';
import {
  toIdiomIndex,
  type IdiomIndexGroup,
} from '@/features/idioms/lib/idiomIndex';
import type { Idiom } from '@/features/idioms/lib/idiomSchema';
import { listValidIdioms } from '@/features/idioms/lib/validIdioms';

export type IdiomListPageProps = {
  newest: Idiom[];
  idiomIndex: IdiomIndexGroup[];
};

const NEWEST_COUNT = 8;

export const getIdiomListPageStaticProps: GetStaticProps<
  IdiomListPageProps
> = () => {
  const summaries = listValidIdioms(); // Newest first

  return {
    props: {
      newest: summaries.slice(0, NEWEST_COUNT),
      // Every idiom, as links that need no JavaScript
      idiomIndex: toIdiomIndex(summaries),
    },
  };
};
