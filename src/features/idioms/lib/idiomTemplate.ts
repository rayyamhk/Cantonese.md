import type { IdiomFrontmatter } from './idiomSchema';

// The frontmatter of a new idiom, for `pnpm gen:content` to fill in an id
export const idiomTemplate: IdiomFrontmatter = {
  id: '',
  term: '',
  termJyutping: '',
  answer: '',
  answerJyutping: '',
  explanation: '',
};
