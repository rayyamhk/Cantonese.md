// Every idiom on the list page, as links in its HTML, so that a crawler sees
// the whole list and not only its first page. Grouped by the first letter of
// the Jyutping of the term, from A to Z, as a reader looks a word up.

import { sortEntries } from './entrySelection';
import type { Idiom } from './idiomSchema';

export type IdiomIndexEntry = Pick<Idiom, 'fileName' | 'term' | 'answer'>;

export type IdiomIndexGroup = {
  letter: string;
  idioms: IdiomIndexEntry[];
};

export const toIdiomIndex = (idioms: Idiom[]): IdiomIndexGroup[] => {
  const groups = Map.groupBy(
    sortEntries(idioms, 'jyutping-asc'),
    ({ termJyutping }) => termJyutping.charAt(0).toUpperCase(),
  );

  return [...groups].map(([letter, idiomsOfLetter]) => ({
    letter,
    idioms: idiomsOfLetter.map(({ fileName, term, answer }) => ({
      fileName,
      term,
      answer,
    })),
  }));
};
