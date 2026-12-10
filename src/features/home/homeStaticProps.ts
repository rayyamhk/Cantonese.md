// Server only

import type { GetStaticProps } from 'next';
import type { EntrySummary } from '@/configurations/types';
import { listValidIdioms } from '@/features/idioms/idiomStaticProps';
import { getSuggestions } from '@/lib/entrySelection';

export type HomePageProps = {
  suggestions: EntrySummary<'idioms'>[];
};

export const getHomeStaticProps: GetStaticProps<HomePageProps> = () => ({
  props: {
    suggestions: getSuggestions(listValidIdioms()),
  },
});
