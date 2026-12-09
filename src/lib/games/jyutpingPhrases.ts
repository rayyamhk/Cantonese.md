// The phrases of 粵拼練習 that come from idioms: their terms and answers, with
// the readings checked in each entry

import type { EntrySummary } from '@/configurations/types';
import { isPlayable, type Phrase } from '@/lib/games/jyutpingGame';

export const phrasesFromIdioms = (idioms: EntrySummary<'idioms'>[]) => {
  const phrases = idioms
    .flatMap(
      ({
        term,
        termJyutping,
        answer,
        answerJyutping,
        contentType,
        fileName,
      }) => {
        const source = { contentType, fileName };
        return [
          { text: term, jyutping: termJyutping, source },
          { text: answer, jyutping: answerJyutping, source },
        ] satisfies Phrase[];
      },
    )
    .filter(isPlayable);

  // Two idioms may share a phrase, which a round must not ask twice. The same
  // text with another reading is another phrase.
  const seen = new Set<string>();
  return phrases.filter(({ text, jyutping }) => {
    const key = `${text} ${jyutping}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
};
