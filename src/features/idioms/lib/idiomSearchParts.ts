import type { SearchPart } from '@/features/search/lib/entrySearch';
import type { IdiomFrontmatter } from './idiomSchema';

// What a search looks at in an idiom: the term first, then the answer
export const idiomSearchParts = ({
  term,
  termJyutping,
  answer,
  answerJyutping,
}: IdiomFrontmatter): SearchPart[] => [
  { text: term, jyutping: termJyutping },
  { text: answer, jyutping: answerJyutping },
];
