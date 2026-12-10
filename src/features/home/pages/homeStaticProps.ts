// Server only

import type { GetStaticProps } from 'next';
import { getSuggestions } from '@/features/idioms/lib/entrySelection';
import type { Idiom } from '@/features/idioms/lib/idiomSchema';
import { listValidIdioms } from '@/features/idioms/pages/idiomStaticProps';

export type HomePageProps = {
  suggestions: Idiom[];
};

export const getHomeStaticProps: GetStaticProps<HomePageProps> = () => ({
  props: {
    suggestions: getSuggestions(listValidIdioms()),
  },
});
