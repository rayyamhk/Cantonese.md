// Targeted Cantonese error nudges for Jyutdle, powered solely by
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
  JyutdleDictionary,
} from './jyutdle';

type SpellingHinter = (letters: string, tone?: string) => string | undefined;

const hinterCache = new WeakMap<JyutdleDictionary, SpellingHinter>();

const getSpellingHinter = (dictionary: JyutdleDictionary): SpellingHinter => {
  const cached = hinterCache.get(dictionary);
  if (cached) {
    return cached;
  }
  const validBases = new Set(dictionary.byLetters.keys());
  const shownSyllables = new Set(
    Object.entries(dictionary.shownCharacters).flatMap(
      ([syllable, character]) => (character ? [syllable] : []),
    ),
  );
  const hinter = createSpellingHinter(validBases, {
    validSyllables: dictionary.validSyllables,
    shownSyllables,
  });
  hinterCache.set(dictionary, hinter);
  return hinter;
};

export const JYUTDLE_IME_NUDGE = '請先切換做英文輸入法。';

const INVALID_TONE_HINTS: Record<string, string> = {
  '7': '粵拼只有 1–6 聲，第 7 聲（陰入）寫做 1。',
  '8': '粵拼只有 1–6 聲，第 8 聲（中入）寫做 3。',
  '9': '粵拼只有 1–6 聲，第 9 聲（陽入）寫做 6。',
  '0': '粵拼只有 1–6 聲，冇第 0 聲。',
};

export const explainJyutdleInputRejection = (
  reason: InputRejection,
  key: string,
  draft: string,
  letterSlots: number,
): string => {
  switch (reason) {
    case 'unusedLetter':
      return explainUnusedLetter(key) ?? `粵拼唔會用到 ${key}。`;
    case 'invalidTone':
      return INVALID_TONE_HINTS[key] ?? '粵拼只有 1–6 聲。';
    case 'invalidKey':
      return '只可以打英文字母（a–z）同聲調（1–6）。';
    case 'needTone': {
      const prefixHint = explainNonJyutpingPrefix(draft);
      return prefixHint
        ? `${prefixHint}；最後一格要入聲調（1–6）。`
        : '最後一格要入聲調（1–6）。';
    }
    case 'needLettersFirst':
      return `要打齊 ${letterSlots} 個字母先入聲調。`;
    case 'pieceTooLong':
      return `得返 ${letterSlots - draft.length} 格，放唔落 ${key}。`;
    case 'full':
      return '';
  }
};

export const explainJyutdleSubmitRejection = (
  reason: GuessRejection,
  rawDraft: string,
  targetLength: number,
  dictionary: JyutdleDictionary,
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
