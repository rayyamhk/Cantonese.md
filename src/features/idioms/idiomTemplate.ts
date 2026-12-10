import type { Frontmatter } from '@/configurations/types';

// The frontmatter of a new idiom, for `pnpm gen:content` to fill in an id
export const idiomTemplate: Frontmatter<'idioms'> = {
  id: '',
  term: '',
  termJyutping: '',
  answer: '',
  answerJyutping: '',
  explanation: '',
};
