// Targeted Cantonese error nudges for 粵拼Wordle, powered by commonMistakes.ts
// against the full dictionary of valid syllables. Never receives or inspects
// today's target answer, so nudges can never leak it.

import { findMistakenForms } from './commonMistakes';
import type {
  GuessRejection,
  InputRejection,
  WordleDictionary,
} from './jyutpingWordle';

type SpellingIndex = {
  byForm: Map<string, string>;
  byLetters: Map<string, string>;
};

const indexCache = new WeakMap<WordleDictionary, SpellingIndex>();

// Maps every mistaken spelling form generated from valid syllables back to its
// Cantonese explanation, built lazily once per dictionary instance.
const getSpellingIndex = (dictionary: WordleDictionary): SpellingIndex => {
  const cached = indexCache.get(dictionary);
  if (cached) {
    return cached;
  }

  const byForm = new Map<string, string>();
  const byLetters = new Map<string, string>();

  // Skip rules that change one valid Jyutping spelling into another everyday
  // spelling (like z↔j or aa↔a) unless no non-Jyutping pattern matches, so
  // habits like y→j, ch→c, sh→s, ts→z, oo→u, ee→i always take precedence.
  const seenLetters = new Set<string>();
  for (const syllable of dictionary.validSyllables) {
    const base = syllable.slice(0, -1);
    const isNewBase = !seenLetters.has(base);
    seenLetters.add(base);

    const forms = findMistakenForms(syllable, ['spelling']);
    for (const { form, mistake } of forms) {
      if (dictionary.validSyllables.has(form)) {
        continue;
      }
      if (!byForm.has(form)) {
        byForm.set(form, mistake.explanation);
      }
      if (isNewBase) {
        const wrongLetters = form.slice(0, -1);
        if (
          !dictionary.byLetters.has(wrongLetters) &&
          !byLetters.has(wrongLetters)
        ) {
          byLetters.set(wrongLetters, mistake.explanation);
        }
      }
    }
  }

  const index = { byForm, byLetters };
  indexCache.set(dictionary, index);
  return index;
};

const NON_JYUTPING_PREFIXES: Array<{ pattern: RegExp; hint: string }> = [
  { pattern: /^ch/, hint: '粵拼冇 ch，寫 c' },
  { pattern: /^sh/, hint: '粵拼冇 sh，寫 s' },
  { pattern: /^zh/, hint: '粵拼冇 zh，寫 z' },
  { pattern: /^ts/, hint: '粵拼冇 ts，寫 z 或 c' },
  { pattern: /^dz/, hint: '粵拼冇 dz，寫 z' },
  { pattern: /^y(?!u)/, hint: '英文 y 嗰個音，粵拼寫 j' },
];

const UNUSED_LETTER_HINTS: Record<string, string> = {
  q: '粵拼冇 q，試下用 c 或者 k。',
  x: '粵拼冇 x，寫 s。',
  r: '粵拼唔會用到 r。',
  v: '粵拼唔會用到 v。',
};

export const explainWordleInputRejection = (
  reason: InputRejection,
  key: string,
  draft: string,
  letterSlots: number,
): string => {
  switch (reason) {
    case 'unusedLetter':
      return UNUSED_LETTER_HINTS[key] ?? `粵拼唔會用到 ${key}。`;
    case 'needTone': {
      const prefix = NON_JYUTPING_PREFIXES.find(({ pattern }) =>
        pattern.test(draft),
      );
      return prefix
        ? `${prefix.hint}；最後一格要入聲調（1–6）。`
        : '最後一格要入聲調（1–6）。';
    }
    case 'needLettersFirst':
      return `要打齊 ${letterSlots} 個字母先入聲調。`;
    case 'full':
      return '';
  }
};

const STOPPED_CODA = /[ptk]$/;
const STOPPED_TONES = new Set(['1', '3', '6']);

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
        const index = getSpellingIndex(dictionary);
        const spellingHint = index.byLetters.get(draft);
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
        if (
          STOPPED_CODA.test(letters) &&
          !STOPPED_TONES.has(tone) &&
          validTones.some((t) => STOPPED_TONES.has(t))
        ) {
          return '收 p、t、k，通常係 1、3、6 聲。';
        }
        return `「${letters}」冇第 ${tone} 聲，試下其他聲調。`;
      }

      const index = getSpellingIndex(dictionary);
      const spellingHint =
        index.byForm.get(draft) ?? index.byLetters.get(letters);
      if (spellingHint) {
        return spellingHint;
      }

      return '搵唔到對應嘅中文字，檢查下拼法。';
    }
    case 'gameOver':
      return '';
  }
};
