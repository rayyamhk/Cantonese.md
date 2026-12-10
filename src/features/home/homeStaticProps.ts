// Server only

import type { GetStaticProps } from 'next';
import { getSuggestions } from '@/features/entries/entrySelection';
import type { Idiom } from '@/features/idioms/idiomSchema';
import { listValidIdioms } from '@/features/idioms/idiomStaticProps';

export type HomePageProps = {
  suggestions: Idiom[];
};

export const getHomeStaticProps: GetStaticProps<HomePageProps> = () => ({
  props: {
    suggestions: getSuggestions(listValidIdioms()),
  },
});
