// The phrases of 粵拼練習 that come from idioms: their terms and answers, with
// the readings checked in each entry

import type { Idiom } from '@/features/idioms/lib/idiomSchema';
import { addresses } from '@/lib/addresses';
import { isPlayable, phraseId, type Phrase } from './jyutpingGame';

export const phrasesFromIdioms = (idioms: Idiom[]) => {
  const phrases = idioms
    .flatMap((idiom) => {
      const { term, answer, explanation, fileName } = idiom;
      const origin = {
        source: { fileName },
        meaning: {
          saying: `${term} ── ${answer}`,
          explanation,
          path: addresses.idiom(fileName).path,
        },
      };
      return [
        { text: term, jyutping: idiom.termJyutping, ...origin },
        { text: answer, jyutping: idiom.answerJyutping, ...origin },
      ] satisfies Phrase[];
    })
    .filter(isPlayable);

  // Two idioms may share a phrase, which a round must not ask twice
  const seen = new Set<string>();
  return phrases.filter((phrase) => {
    const id = phraseId(phrase);
    if (seen.has(id)) {
      return false;
    }
    seen.add(id);
    return true;
  });
};
