import {
  splitFinal,
  splitSyllable,
  SYLLABIC_NASALS,
} from '@/features/jyutping/lib/syllableParts';

// The assist keyboard's name, whatever step it is on
export const ASSIST_KEYBOARD_NAME = /^粵拼輔助鍵盤：/;

// The names of the assist keyboard's keys that build a syllable, such as
// 聲母 m, 韻母 a, 韻尾 i（ai） and 第 4 聲 for mai4, or 無聲母, 韻母 ng and
// 第 5 聲 for ng5. The unit and browser tests both tap them.
export const assistKeysOf = (syllable: string): (string | RegExp)[] => {
  const { initial, final, tone } = splitSyllable(syllable);
  const { nucleus, coda } = splitFinal(final);
  const isNasal = SYLLABIC_NASALS.includes(nucleus);
  return [
    initial ? `聲母 ${initial}` : '無聲母',
    `韻母 ${nucleus}`,
    ...(isNasal ? [] : [coda ? `韻尾 ${coda}（${final}）` : '無韻尾']),
    new RegExp(`^第 ${tone} 聲`),
  ];
};
