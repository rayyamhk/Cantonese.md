// Targeted Cantonese error nudges for Jyutdle, powered directly by shared
// non-Jyutping scheme rules in commonMistakes/. Never receives or inspects
// today's target answer, so nudges can never leak it.

import {
  explainTyped,
  type Typed,
} from '@/features/jyutping/lib/commonMistakes';
import type {
  GuessRejection,
  InputRejection,
  JyutdleDictionary,
} from './jyutdle';

export const JYUTDLE_IME_NUDGE = '請先切換做英文輸入法。';

const explain = (typed: Typed) => explainTyped(typed)?.explanation;

export const explainJyutdleInputRejection = (
  reason: InputRejection,
  key: string,
  draft: string,
  letterSlots: number,
): string => {
  switch (reason) {
    case 'unusedLetter':
      return explain({ key }) ?? `粵拼唔會用到 ${key}。`;
    case 'invalidTone':
      return (
        explain({ key }) ??
        (key === '0' ? '粵拼只有 1–6 聲，冇第 0 聲。' : '粵拼只有 1–6 聲。')
      );
    case 'invalidKey':
      return '只可以打英文字母（a–z）同聲調（1–6）。';
    case 'needTone': {
      // The sentence about the initial runs on into the one about the tone
      const prefixHint = explain({ start: draft })?.replace(/。$/, '');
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
        const spellingHint = explain({ letters: draft });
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
          explain({ letters, tone, tones: validTones }) ??
          `「${letters}」冇第 ${tone} 聲，試下其他聲調。`
        );
      }

      const spellingHint = explain({ letters });
      if (spellingHint) {
        return spellingHint;
      }

      return `粵拼冇「${letters}」呢個音。`;
    }
    case 'gameOver':
      return '';
  }
};
