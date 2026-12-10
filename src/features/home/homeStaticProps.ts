// Server only

import type { GetStaticProps } from 'next';
import type { Idiom } from '@/features/idioms/idiomSchema';
import { listValidIdioms } from '@/features/idioms/idiomStaticProps';
import { getSuggestions } from '@/lib/entrySelection';

export type HomePageProps = {
  suggestions: Idiom[];
};

export const getHomeStaticProps: GetStaticProps<HomePageProps> = () => ({
  props: {
    suggestions: getSuggestions(listValidIdioms()),
  },
});
