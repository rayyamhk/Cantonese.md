// Server only

import type { GetStaticProps } from 'next';
import { getPage } from '@/features/idioms/lib/entrySelection';
import type { Idiom } from '@/features/idioms/lib/idiomSchema';
import { defaultListAddress } from '@/features/idioms/lib/listAddress';
import { listValidIdioms } from '@/features/idioms/lib/validIdioms';

export type IdiomListPageProps = {
  firstPage: Idiom[];
  entryCount: number;
};

export const getIdiomListPageStaticProps: GetStaticProps<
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
