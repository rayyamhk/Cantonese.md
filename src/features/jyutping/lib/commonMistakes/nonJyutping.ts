// Context-free LSHK Jyutping scheme violations. Each SchemeRule co-locates its
// forward `makeWrong` (used by commonMistakes when the target syllable is
// known) with its direct `diagnoseRaw` / `diagnoseParts` (used by Jyutdle
// directly on typed letters without knowing any target or inverting a
// dictionary).

import { type Parts, splitSyllable } from '../syllableParts';
import {
  isSyllabic,
  type Rule,
  swapEnding,
  swapInFinal,
  swapInitial,
  wrongTonesMatching,
} from './types';

type SchemeRule = Rule & {
  // Runs on raw lowercase letters before splitting a legal Jyutping initial
  // (for non-Jyutping initials like ch/y-/gu+vowel, and syllabic mm/hm).
  diagnoseRaw?: (letters: string) => string | undefined;
  // Runs after splitting off any legal Jyutping initial into { initial, final }.
  diagnoseParts?: (initial: string, final: string) => string | undefined;
};

const notInJyutping = (from: string, to: string) =>
  `粵拼冇 ${to}，寫 ${from}。`;

// Initials spelt with letters outside Jyutping, longest prefix first for direct
// matching so tsz beats ts and ch beats c.
const NON_JYUTPING_INITIALS: Record<string, readonly string[]> = {
  z: ['zh', 'ts', 'ch', 'tz', 'dz', 'tsz'],
  c: ['ch', 'ts', 'q', 'tsz'],
  s: ['sh', 'x'],
};

const nonJyutpingInitialPrefixes = (() => {
  const byWrong = new Map<string, Set<string>>();
  for (const [from, wrongs] of Object.entries(NON_JYUTPING_INITIALS)) {
    for (const to of wrongs) {
      let set = byWrong.get(to);
      if (!set) {
        set = new Set();
        byWrong.set(to, set);
      }
      set.add(from);
    }
  }
  return [...byWrong.entries()]
    .map(([to, fromSet]) => ({
      to,
      explanation: notInJyutping([...fromSet].sort().join(' 或者 '), to),
    }))
    .sort((a, b) => b.to.length - a.to.length);
})();

const GW_KW_U_INITIALS: Record<string, readonly string[]> = {
  gw: ['gu', 'ku', 'qu'],
  kw: ['ku', 'gu', 'qu'],
};
const GW_KW_U_PATTERN = /^(?:(?:gu|ku)(?:[ao]|e(?![nt]$)|i.)|qu[aeiou])/;
const GW_KW_BEFORE_U_FINALS = new Set(['u', 'ui', 'un', 'ut']);

const BARE_AA_WRONGS = new Set(['a', 'ah', 'ar']);
const EO_BEFORE_INT_WRONGS = ['oe', 'eu'] as const;
const OE_WRONGS = new Set(['eo', 'eu']);
const YU_WRONGS = ['ue', 'y', 'yue'] as const;
const BARE_YU_INITIALS = new Set(['c', 's', 'z']);
const JYU_WRONGS = ['yu', 'jy', 'y', 'yue'] as const;
const S_I_WRONGS = new Set(['ze', 'z']);

// Exact final → non-Jyutping spellings (e.g. ou → ow, oh).
const EXACT_NON_JYUTPING_FINALS: ReadonlyArray<
  readonly [from: string, to: readonly string[]]
> = [
  ['ou', ['ow', 'oh']],
  ['o', ['aw', 'or', 'oh']],
  ['ei', ['ee', 'ay']],
  ['i', ['ee']],
  ['au', ['ow']],
  ['iu', ['iew', 'ew']],
  ['eoi', ['eoy']],
  ['eon', ['uen']],
  ['aai', ['ay']],
  ['ai', ['ay']],
  ['ei', ['ey']],
  ['oi', ['oy']],
  ['e', ['eh']],
  // As in pinyin
  ['aau', ['ao']],
  ['au', ['ao']],
  ['ou', ['ao']],
  ['iu', ['iao']],
  ['in', ['ian']],
  ['o', ['uo']],
];

const exactNonJyutpingFinals = (() => {
  const byWrong = new Map<string, Set<string>>();
  for (const [from, wrongs] of EXACT_NON_JYUTPING_FINALS) {
    for (const to of wrongs) {
      let set = byWrong.get(to);
      if (!set) {
        set = new Set();
        byWrong.set(to, set);
      }
      set.add(from);
    }
  }
  return new Map(
    [...byWrong.entries()].map(([to, fromSet]) => [
      to,
      notInJyutping([...fromSet].sort().join(' 或者 '), to),
    ]),
  );
})();

const SYLLABIC_M_WRONGS = new Set(['mm', 'hm']);
const OO_PATTERN = /^oo(?:[intk]|ng)?$/;

const STOPPED_CODA_WRONGS: ReadonlyArray<readonly [string, string]> = [
  ['p', 'b'],
  ['t', 'd'],
  ['k', 'g'],
];
const STOPPED_CODA_WRONG_PATTERN = new RegExp(
  `^[aeiouy]+[${STOPPED_CODA_WRONGS.map(([, to]) => to).join('')}]$`,
);

export const STOPPED_CODA = /[ptk]$/;
export const STOPPED_TONES = new Set(['1', '3', '6']);
const STOPPED_TONE_EXPLANATION = '收 p、t、k，通常係 1、3、6 聲。';

export const isStoppedToneParts = (right: Parts, to: string) =>
  STOPPED_CODA.test(right.final) &&
  STOPPED_TONES.has(right.tone) &&
  !STOPPED_TONES.has(to);

export const nonJyutpingLetterRules: readonly SchemeRule[] = [
  {
    kind: 'nonJyutping',
    part: 'initial',
    // The j of jyu goes with its yu, below
    makeWrong: (right) =>
      right.final.startsWith('yu') ? [] : swapInitial({ j: ['y'] })(right),
    explain: () => '英文 y 嗰個音，粵拼寫 j。',
    diagnoseRaw: (letters) =>
      /^y(?:[aeio]|u(?:k|ng)$)/.test(letters)
        ? '英文 y 嗰個音，粵拼寫 j。'
        : undefined,
  },
  {
    kind: 'nonJyutping',
    part: 'initial',
    // Placed before NON_JYUTPING_INITIALS so qu+vowel (quong) beats lone q (qing).
    // Skip gu/ku before bare i, where gu+i would spell the legal syllable gui.
    makeWrong: (right) =>
      right.final === 'i'
        ? swapInitial({ gw: ['qu'], kw: ['qu'] })(right)
        : swapInitial(GW_KW_U_INITIALS)(right),
    explain: (from) => `${from} 係一個聲母，寫 w，唔寫 u。`,
    diagnoseRaw: (letters) =>
      GW_KW_U_PATTERN.test(letters)
        ? `${Object.keys(GW_KW_U_INITIALS).sort().join(' 或者 ')} 係一個聲母，寫 w，唔寫 u。`
        : undefined,
  },
  {
    kind: 'nonJyutping',
    part: 'initial',
    makeWrong: swapInitial(NON_JYUTPING_INITIALS),
    explain: notInJyutping,
    diagnoseRaw: (letters) =>
      nonJyutpingInitialPrefixes.find(({ to }) => letters.startsWith(to))
        ?.explanation,
  },
  {
    kind: 'nonJyutping',
    part: 'initial',
    makeWrong: (right) =>
      GW_KW_BEFORE_U_FINALS.has(right.final)
        ? swapInitial({ g: ['gw', 'kw'], k: ['kw'] })(right)
        : [],
    explain: () => '後面係 u，唔使加 w。',
    diagnoseParts: (initial, final) =>
      (initial === 'gw' || initial === 'kw') && GW_KW_BEFORE_U_FINALS.has(final)
        ? '後面係 u，唔使加 w。'
        : undefined,
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: swapInFinal(/^aa$/, [...BARE_AA_WRONGS]),
    explain: () => '後面冇韻尾，一定寫 aa。',
    diagnoseParts: (_, final) =>
      BARE_AA_WRONGS.has(final) ? '後面冇韻尾，一定寫 aa。' : undefined,
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: swapInFinal(/^eo(?=[int]$)/, EO_BEFORE_INT_WRONGS),
    explain: (_, to) => `i、n、t 前面寫 eo，唔寫 ${to}。`,
    diagnoseParts: (_, final) => {
      const match = /^(oe|eu)[int]$/.exec(final);
      return match ? `i、n、t 前面寫 eo，唔寫 ${match[1]}。` : undefined;
    },
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: swapInFinal(/^oe(?=ng|k)/, [...OE_WRONGS]),
    explain: () => 'ng、k 前面寫 oe。',
    diagnoseParts: (_, final) =>
      /^(?:eo|eu)(?:ng|k)$/.test(final) ? 'ng、k 前面寫 oe。' : undefined,
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: swapInFinal(/^oe$/, [...OE_WRONGS]),
    explain: () => '後面冇韻尾，寫 oe。',
    diagnoseParts: (_, final) =>
      OE_WRONGS.has(final) ? '後面冇韻尾，寫 oe。' : undefined,
  },
  {
    kind: 'nonJyutping',
    part: 'letters',
    // The j and the yu run together, so it changes both parts
    makeWrong: ({ initial, final }) =>
      initial === 'j' && final.startsWith('yu')
        ? JYU_WRONGS.map((to) => ({
            parts: { initial: '', final: final.replace('yu', to) },
            from: 'jyu',
            to,
          }))
        : [],
    explain: () => 'j 同 yu 都要寫：jyu。',
    diagnoseParts: (initial, final) =>
      (initial === '' && /^(?:yu|y|yue)[nt]?$/.test(final)) ||
      (initial === 'j' && /^y[nt]?$/.test(final))
        ? 'j 同 yu 都要寫：jyu。'
        : undefined,
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: (right) =>
      right.initial === 'j' ? [] : swapInFinal(/^yu/, YU_WRONGS)(right),
    explain: () => 'yu 係一個音，兩個字母都要寫。',
    diagnoseParts: (initial, final) =>
      initial !== '' &&
      initial !== 'j' &&
      (final === 'y'
        ? BARE_YU_INITIALS.has(initial)
        : /^(?:ue|yue)[nt]?$|^y[nt]$/.test(final))
        ? 'yu 係一個音，兩個字母都要寫。'
        : undefined,
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: swapInFinal(/^ei$/, ['ie']),
    explain: () => '「飛」嗰個音，寫 ei。',
    diagnoseParts: (_, final) =>
      final === 'ie' ? notInJyutping('ei 或者 i', 'ie') : undefined,
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    // Hong Kong romanization sze/sz applies to s + i (such as 詩), not other initials
    makeWrong: (right) =>
      swapInFinal(
        /^i$/,
        right.initial === 's' ? ['ie', ...S_I_WRONGS] : ['ie'],
      )(right),
    explain: () => '「詩」嗰個音，寫 i。',
    diagnoseParts: (initial, final) =>
      initial === 's' && S_I_WRONGS.has(final)
        ? '「詩」嗰個音，寫 i。'
        : undefined,
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: (right) => [
      ...EXACT_NON_JYUTPING_FINALS.flatMap(([from, wrongs]) =>
        right.final === from
          ? wrongs.map((to) => ({ parts: { final: to }, from, to }))
          : [],
      ),
      ...swapInFinal(/^u(?=([intk]|ng)?$)/, ['oo'])(right),
      ...(isSyllabic(right) && right.final === 'm'
        ? [...SYLLABIC_M_WRONGS].map((to) => ({
            parts: { final: to },
            from: 'm',
            to,
          }))
        : []),
    ],
    explain: notInJyutping,
    diagnoseRaw: (letters) =>
      SYLLABIC_M_WRONGS.has(letters) ? notInJyutping('m', letters) : undefined,
    diagnoseParts: (_, final) =>
      exactNonJyutpingFinals.get(final) ??
      (OO_PATTERN.test(final) ? notInJyutping('u', 'oo') : undefined),
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: swapInFinal(/^ai$/, ['y']),
    explain: () => '「米」嗰個音，寫 ai。',
    diagnoseParts: (_, final) =>
      final === 'y' ? '「米」嗰個音，寫 ai。' : undefined,
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: (right) =>
      STOPPED_CODA_WRONGS.flatMap(([from, to]) => swapEnding(from, to)(right)),
    explain: () => '粵拼收 p、t、k，唔寫 b、d、g。',
    diagnoseParts: (_, final) =>
      STOPPED_CODA_WRONG_PATTERN.test(final)
        ? '粵拼收 p、t、k，唔寫 b、d、g。'
        : undefined,
  },
];

export const stoppedCodaToneRule: Rule = {
  kind: 'nonJyutping',
  part: 'tone',
  makeWrong: (right) => wrongTonesMatching(right, isStoppedToneParts),
  explain: () => STOPPED_TONE_EXPLANATION,
};

// Explains a non-Jyutping single letter (such as q or x). Pressing q alone
// could be starting Pinyin q- (c) or English qu- (kw/k), so suggest both.
export const explainUnusedLetter = (letter: string): string | undefined => {
  if (letter === 'q') {
    return '粵拼冇 q，試下用 c 或者 k。';
  }
  return nonJyutpingInitialPrefixes.find(({ to }) => to === letter)
    ?.explanation;
};

// Explains a non-Jyutping initial prefix at the start of an unfinished spelling
// (such as chaa or guaa when a player runs out of letter slots), without trailing period.
export const explainNonJyutpingPrefix = (
  letters: string,
): string | undefined => {
  const lower = letters.toLowerCase();
  for (const rule of nonJyutpingLetterRules) {
    if (rule.part !== 'initial') {
      continue;
    }
    const hit = rule.diagnoseRaw?.(lower);
    if (hit) {
      return hit.replace(/。$/, '');
    }
  }
  return undefined;
};

// Explains a wrong tone on a valid stopped-coda (-p/-t/-k) letter base
export const explainStoppedCodaTone = (
  letters: string,
  tone: string,
  validTones: readonly string[],
): string | undefined => {
  if (
    STOPPED_CODA.test(letters) &&
    !STOPPED_TONES.has(tone) &&
    validTones.some((t) => STOPPED_TONES.has(t))
  ) {
    return STOPPED_TONE_EXPLANATION;
  }
  return undefined;
};

// Diagnoses a typed toneless letter string directly against the shared LSHK
// Jyutping scheme rules. Returns undefined for legal Jyutping and for
// valid-looking phonological gaps.
export const diagnoseNonJyutping = (rawLetters: string): string | undefined => {
  const letters = rawLetters.toLowerCase();
  if (!/^[a-z]+$/.test(letters)) {
    return undefined;
  }

  for (const rule of nonJyutpingLetterRules) {
    const hit = rule.diagnoseRaw?.(letters);
    if (hit) {
      return hit;
    }
  }

  const { initial, final } = splitSyllable(`${letters}1`);
  for (const rule of nonJyutpingLetterRules) {
    const hit = rule.diagnoseParts?.(initial, final);
    if (hit) {
      return hit;
    }
  }

  return undefined;
};
