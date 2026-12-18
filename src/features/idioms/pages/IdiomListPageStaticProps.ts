// Server only

import type { GetStaticProps } from 'next';
import {
  toIdiomIndex,
  type IdiomIndexGroup,
} from '@/features/idioms/lib/idiomIndex';
import { listValidIdioms } from '@/features/idioms/lib/validIdioms';

export type IdiomListPageProps = {
  idiomIndex: IdiomIndexGroup[];
};

export const getIdiomListPageStaticProps: GetStaticProps<
  IdiomListPageProps
> = () => ({
  // Every idiom, as links that need no JavaScript
  props: { idiomIndex: toIdiomIndex(listValidIdioms()) },
});
