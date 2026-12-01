import type { ContentType } from './registry';
import type { Frontmatter, SearchMetadata } from './types';

// A piece of an entry that a search looks at, such as its term
export type SearchPart = {
  text: string;
  jyutping: string;
};

export const searchProviders: {
  [K in ContentType]: {
    // In reading order, the term first
    toSearchParts: (frontmatter: Frontmatter<K>) => SearchPart[];
    toSearchEntry: (frontmatter: Frontmatter<K>) => SearchMetadata;
  };
} = {
  idioms: {
    toSearchParts: ({ term, termJyutping, answer, answerJyutping }) => [
      { text: term, jyutping: termJyutping },
      { text: answer, jyutping: answerJyutping },
    ],
    toSearchEntry: (frontmatter) => ({
      searchText: `${frontmatter.term}${frontmatter.answer}`,
      searchJyutping: `${frontmatter.termJyutping} ${frontmatter.answerJyutping}`,
    }),
  },
};
