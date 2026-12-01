import type { ContentType } from './registry';
import type { Frontmatter } from './types';

// A piece of an entry that a search looks at, such as its term
export type SearchPart = {
  text: string;
  jyutping: string;
};

export const searchProviders: {
  [K in ContentType]: {
    // In reading order, the term first
    toSearchParts: (frontmatter: Frontmatter<K>) => SearchPart[];
  };
} = {
  idioms: {
    toSearchParts: ({ term, termJyutping, answer, answerJyutping }) => [
      { text: term, jyutping: termJyutping },
      { text: answer, jyutping: answerJyutping },
    ],
  },
};
