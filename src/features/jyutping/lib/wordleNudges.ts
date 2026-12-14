// Targeted Cantonese error nudges for 粵拼Wordle, powered solely by
// commonMistakes.ts against the full dictionary of valid syllables. Never
// receives or inspects today's target answer, so nudges can never leak it.

import {
  createSpellingHinter,
  explainNonJyutpingPrefix,
  explainStoppedCodaTone,
  explainUnusedLetter,
} from './commonMistakes';
import type {
  GuessRejection,
  InputRejection,
  WordleDictionary,
} from './jyutpingWordle';
import { ladderSyllables } from './ladderSyllables';

type SpellingHinter = (letters: string, tone?: string) => string | undefined;

const shownSyllables = new Set(
  Object.entries(ladderSyllables).flatMap(([syllable, character]) =>
    character ? [syllable] : [],
  ),
);

const hinterCache = new WeakMap<WordleDictionary, SpellingHinter>();

const getSpellingHinter = (dictionary: WordleDictionary): SpellingHinter => {
  const cached = hinterCache.get(dictionary);
  if (cached) {
    return cached;
  }
  const validBases = new Set(dictionary.byLetters.keys());
  const hinter = createSpellingHinter(validBases, {
    validSyllables: dictionary.validSyllables,
    shownSyllables,
  });
  hinterCache.set(dictionary, hinter);
  return hinter;
};

export const explainWordleInputRejection = (
  reason: InputRejection,
  key: string,
  draft: string,
  letterSlots: number,
): string => {
  switch (reason) {
    case 'unusedLetter':
      return explainUnusedLetter(key) ?? `粵拼唔會用到 ${key}。`;
    case 'needTone': {
      const prefixHint = explainNonJyutpingPrefix(draft);
      return prefixHint
        ? `${prefixHint}；最後一格要入聲調（1–6）。`
        : '最後一格要入聲調（1–6）。';
    }
    case 'needLettersFirst':
      return `要打齊 ${letterSlots} 個字母先入聲調。`;
    case 'full':
      return '';
  }
};

export const explainWordleSubmitRejection = (
  reason: GuessRejection,
  rawDraft: string,
  targetLength: number,
  dictionary: WordleDictionary,
): string => {
  const draft = rawDraft.toLowerCase();

  switch (reason) {
    case 'missingTone': {
      if (!dictionary.byLetters.has(draft)) {
        const spellingHint = getSpellingHinter(dictionary)(draft);
        if (spellingHint) {
          return `${spellingHint} 記得最後加聲調（1–6）。`;
        }
      }
      return '記得最後加聲調（1–6）。';
    }
    case 'incomplete':
      return `未打完，仲差 ${targetLength - draft.length} 格。`;
    case 'duplicate':
      return '你已經估過呢個音喇。';
    case 'invalid': {
      const letters = draft.slice(0, -1);
      const tone = draft.slice(-1);
      const validTones = dictionary.byLetters.get(letters);

      if (validTones) {
        return (
          explainStoppedCodaTone(letters, tone, validTones) ??
          `「${letters}」冇第 ${tone} 聲，試下其他聲調。`
        );
      }

      const spellingHint = getSpellingHinter(dictionary)(letters, tone);
      if (spellingHint) {
        return spellingHint;
      }

      return '搵唔到對應嘅中文字，檢查下拼法。';
    }
    case 'gameOver':
      return '';
  }
};
