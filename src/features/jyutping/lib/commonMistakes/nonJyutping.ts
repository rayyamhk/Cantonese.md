// Context-free LSHK Jyutping scheme violations. Each SchemeRule co-locates its
// forward `makeWrong` (used by commonMistakes when the target syllable is
// known) with its direct `diagnoseRaw` / `diagnoseParts` (used by Jyutdle
// directly on typed letters without knowing any target or inverting a
// dictionary). Direct checks return only `{ from, to }`; the rule's own
// `explain` produces the Cantonese sentence so both sides share one wording.
//
// List order in `nonJyutpingLetterRules` is Jyutdle's priority:
// `diagnoseNonJyutping` runs every `diagnoseRaw` in list order first, then
// splits off any legal initial and runs every `diagnoseParts` in list order,
// returning the first match. Moving a rule can change what Jyutdle says — for
// example, `gu`/`ku`/`qu` precedes lone `q`, `jyu` precedes `yu`, and `yu`
// precedes the exact-final rule (so `guen` gets the `yu` nudge, not
// `uen → eon`). Any rule Jyutdle should catch must provide `diagnoseRaw` or
// `diagnoseParts`.

import { isStopped, type Parts, splitSyllable } from '../syllableParts';
import {
  isSyllabic,
  swapEnding,
  swapInFinal,
  swapInitial,
  swapNucleus,
  wrongTonesMatching,
} from './ruleHelpers';
import type { Rule } from './types';

type DirectMatch = { from: string; to: string };

type SchemeRule = Rule & {
  // Runs on raw lowercase letters before splitting a legal Jyutping initial
  // (for non-Jyutping initials like ch/y-/gu+vowel, and syllabic mm/hm).
  diagnoseRaw?: (letters: string) => DirectMatch | undefined;
  // Runs after splitting off any legal Jyutping initial into { initial, final }.
  diagnoseParts?: (initial: string, final: string) => DirectMatch | undefined;
};

const notInJyutping = (from: string, to: string) =>
  `粵拼冇 ${to}，寫 ${from}。`;

// Groups a "right → wrong spellings" table into "wrong spelling → right
// options joined with 或者" so direct checks can pass it to `notInJyutping`.
const groupWrongSpellings = (
  entries: ReadonlyArray<readonly [string, readonly string[]]>,
): Map<string, string> => {
  const byWrong = new Map<string, Set<string>>();
  for (const [from, wrongs] of entries) {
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
      [...fromSet].sort().join(' 或者 '),
    ]),
  );
};

// Initials spelt with letters outside Jyutping.
const NON_JYUTPING_INITIALS: Record<string, readonly string[]> = {
  z: ['zh', 'ts', 'ch', 'tz', 'dz', 'tsz'],
  c: ['ch', 'ts', 'q', 'tsz'],
  s: ['sh', 'x'],
};

// Longest prefix first for direct matching so tsz beats ts.
const nonJyutpingInitialPrefixes: readonly DirectMatch[] = [
  ...groupWrongSpellings(Object.entries(NON_JYUTPING_INITIALS)).entries(),
]
  .map(([to, from]) => ({ from, to }))
  .sort((a, b) => b.to.length - a.to.length);

const GW_KW_U_INITIALS: Record<string, readonly string[]> = {
  gw: ['gu', 'ku', 'qu'],
  kw: ['ku', 'gu', 'qu'],
};
const GW_KW_U_PATTERN = /^(?:(?:gu|ku)(?:[ao]|e(?![nt]$)|i.)|qu[aeiou])/;
const GW_KW_BEFORE_U_INITIALS: Record<string, readonly string[]> = {
  g: ['gw', 'kw'],
  k: ['kw'],
};
const gwKwBeforeUInitials = groupWrongSpellings(
  Object.entries(GW_KW_BEFORE_U_INITIALS),
);
const GW_KW_BEFORE_U_FINALS = new Set(['u', 'ui', 'un', 'ut']);

const BARE_AA_WRONGS: readonly string[] = ['a', 'ah', 'ar'];
const EO_BEFORE_INT_WRONGS: readonly string[] = ['oe', 'eu'];
const OE_WRONGS: readonly string[] = ['eo', 'eu'];
const YU_WRONGS: readonly string[] = ['ue', 'y', 'yue'];
const BARE_YU_INITIALS = new Set(['c', 's', 'z']);
const JYU_WRONGS: readonly string[] = ['yu', 'jy', 'y', 'yue'];
const JYU_BARE_Y_PATTERN = /^(?:(yue|yu|y)[nt]?|(yua)n)$/;
const S_I_WRONGS: readonly string[] = ['ze', 'z'];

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

const exactNonJyutpingFinals = groupWrongSpellings(EXACT_NON_JYUTPING_FINALS);

const SYLLABIC_M_WRONGS: readonly string[] = ['mm', 'hm'];
const OO_PATTERN = /^oo(?:[intk]|ng)?$/;

const STOPPED_CODA_WRONGS: ReadonlyArray<readonly [string, string]> = [
  ['p', 'b'],
  ['t', 'd'],
  ['k', 'g'],
];
const stoppedCodaFromWrong = new Map(
  STOPPED_CODA_WRONGS.map(([from, to]) => [to, from]),
);
const STOPPED_CODA_WRONG_PATTERN = new RegExp(
  `^[aeiouy]+[${STOPPED_CODA_WRONGS.map(([, to]) => to).join('')}]$`,
);

export const STOPPED_TONES = new Set(['1', '3', '6']);

const isWrongStoppedCodaTone = (
  letters: string,
  tone: string,
  validTones: readonly string[],
): boolean =>
  isStopped(letters) &&
  !STOPPED_TONES.has(tone) &&
  validTones.some((t) => STOPPED_TONES.has(t));

// For a known target syllable: true when it is a stopped-coda syllable in a
// stopped tone (1, 3 or 6) and the typed tone is not.
export const isWrongStoppedToneForSyllable = (
  right: Parts,
  to: string,
): boolean => isWrongStoppedCodaTone(right.final, to, [right.tone]);

const yInitialRule: SchemeRule = {
  kind: 'nonJyutping',
  part: 'initial',
  // The j of jyu goes with its yu, below
  makeWrong: (right) =>
    right.final.startsWith('yu') ? [] : swapInitial({ j: ['y'] })(right),
  explain: () => '英文 y 嗰個音，粵拼寫 j。',
  diagnoseRaw: (letters) =>
    letters.startsWith('y') && !JYU_BARE_Y_PATTERN.test(letters)
      ? { from: 'j', to: 'y' }
      : undefined,
};

const gwKwUInitialRule: SchemeRule = {
  kind: 'nonJyutping',
  part: 'initial',
  // Placed before nonJyutpingInitialRule so qu+vowel (quong) beats lone q (qing).
  // Skip gu/ku before bare i, where gu+i would spell the legal syllable gui.
  makeWrong: (right) =>
    right.final === 'i'
      ? swapInitial({ gw: ['qu'], kw: ['qu'] })(right)
      : swapInitial(GW_KW_U_INITIALS)(right),
  explain: (from) => `${from} 係一個聲母，寫 w，唔寫 u。`,
  diagnoseRaw: (letters) =>
    GW_KW_U_PATTERN.test(letters)
      ? {
          from: Object.keys(GW_KW_U_INITIALS).sort().join(' 或者 '),
          to: letters.slice(0, 2),
        }
      : undefined,
};

const nonJyutpingInitialRule: SchemeRule = {
  kind: 'nonJyutping',
  part: 'initial',
  makeWrong: swapInitial(NON_JYUTPING_INITIALS),
  explain: notInJyutping,
  diagnoseRaw: (letters) =>
    nonJyutpingInitialPrefixes.find(({ to }) => letters.startsWith(to)),
};

// Initial-prefix rules whose raw checks fire on unfinished spellings before a
// tone is entered (excludes whole-syllable raw checks like syllabic mm/hm).
const nonJyutpingInitialPrefixRules: readonly SchemeRule[] = [
  yInitialRule,
  gwKwUInitialRule,
  nonJyutpingInitialRule,
];

export const nonJyutpingLetterRules: readonly SchemeRule[] = [
  ...nonJyutpingInitialPrefixRules,
  {
    kind: 'nonJyutping',
    part: 'initial',
    makeWrong: (right) =>
      GW_KW_BEFORE_U_FINALS.has(right.final)
        ? swapInitial(GW_KW_BEFORE_U_INITIALS)(right)
        : [],
    explain: () => '後面係 u，唔使加 w。',
    diagnoseParts: (initial, final) => {
      const from = GW_KW_BEFORE_U_FINALS.has(final)
        ? gwKwBeforeUInitials.get(initial)
        : undefined;
      return from ? { from, to: initial } : undefined;
    },
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: swapInFinal(/^aa$/, BARE_AA_WRONGS),
    explain: () => '後面冇韻尾，一定寫 aa。',
    diagnoseParts: (_, final) =>
      BARE_AA_WRONGS.includes(final) ? { from: 'aa', to: final } : undefined,
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: swapNucleus('eo', EO_BEFORE_INT_WRONGS, (coda) =>
      ['i', 'n', 't'].includes(coda),
    ),
    explain: (_, to) => `i、n、t 前面寫 eo，唔寫 ${to}。`,
    diagnoseParts: (_, final) => {
      const match = /^(oe|eu)[int]$/.exec(final);
      return match ? { from: 'eo', to: match[1]! } : undefined;
    },
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: swapNucleus('oe', OE_WRONGS, (coda) =>
      ['ng', 'k'].includes(coda),
    ),
    explain: () => 'ng、k 前面寫 oe。',
    diagnoseParts: (_, final) => {
      const match = /^(eo|eu)(?:ng|k)$/.exec(final);
      return match ? { from: 'oe', to: match[1]! } : undefined;
    },
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: swapInFinal(/^oe$/, OE_WRONGS),
    explain: () => '後面冇韻尾，寫 oe。',
    diagnoseParts: (_, final) =>
      OE_WRONGS.includes(final) ? { from: 'oe', to: final } : undefined,
  },
  {
    kind: 'nonJyutping',
    part: 'letters',
    // The j and the yu run together, so it changes both parts
    makeWrong: ({ initial, final }) =>
      initial === 'j' && final.startsWith('yu')
        ? [
            ...JYU_WRONGS.map((to) => ({
              parts: { initial: '', final: final.replace('yu', to) },
              from: 'jyu',
              to,
            })),
            // As in pinyin yuan (元/園/院)
            ...(final === 'yun'
              ? [
                  {
                    parts: { initial: '', final: 'yuan' },
                    from: 'jyu',
                    to: 'yua',
                  },
                ]
              : []),
          ]
        : [],
    explain: () => 'j 同 yu 都要寫：jyu。',
    diagnoseParts: (initial, final) => {
      if (initial === '') {
        const match = JYU_BARE_Y_PATTERN.exec(final);
        return match ? { from: 'jyu', to: (match[1] ?? match[2])! } : undefined;
      }
      return initial === 'j' && /^y[nt]?$/.test(final)
        ? { from: 'jyu', to: 'jy' }
        : undefined;
    },
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: (right) =>
      right.initial === 'j' ? [] : swapNucleus('yu', YU_WRONGS)(right),
    explain: () => 'yu 係一個音，兩個字母都要寫。',
    diagnoseParts: (initial, final) => {
      if (initial === '' || initial === 'j') {
        return undefined;
      }
      if (final === 'y') {
        return BARE_YU_INITIALS.has(initial)
          ? { from: 'yu', to: 'y' }
          : undefined;
      }
      const match = /^(ue|yue)[nt]?$|^(y)[nt]$/.exec(final);
      return match ? { from: 'yu', to: (match[1] ?? match[2])! } : undefined;
    },
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: swapInFinal(/^ei$/, ['ie']),
    explain: () => '「飛」嗰個音，寫 ei。',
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
      initial === 's' && S_I_WRONGS.includes(final)
        ? { from: 'i', to: final }
        : undefined,
  },
  {
    // Direct-only check for ie: practice uses the ei and i rules above, whose
    // wordings depend on the target sound, so Jyutdle names both options here.
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: () => [],
    explain: notInJyutping,
    diagnoseParts: (_, final) =>
      final === 'ie' ? { from: 'ei 或者 i', to: 'ie' } : undefined,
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
      ...swapNucleus('u', ['oo'], (coda) =>
        ['', 'i', 'n', 't', 'k', 'ng'].includes(coda),
      )(right),
      ...(isSyllabic(right) && right.final === 'm'
        ? SYLLABIC_M_WRONGS.map((to) => ({
            parts: { final: to },
            from: 'm',
            to,
          }))
        : []),
    ],
    explain: notInJyutping,
    diagnoseRaw: (letters) =>
      SYLLABIC_M_WRONGS.includes(letters)
        ? { from: 'm', to: letters }
        : undefined,
    diagnoseParts: (_, final) => {
      const from = exactNonJyutpingFinals.get(final);
      if (from) {
        return { from, to: final };
      }
      return OO_PATTERN.test(final) ? { from: 'u', to: 'oo' } : undefined;
    },
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: swapInFinal(/^ai$/, ['y']),
    explain: () => '「米」嗰個音，寫 ai。',
    diagnoseParts: (_, final) =>
      final === 'y' ? { from: 'ai', to: 'y' } : undefined,
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: (right) =>
      STOPPED_CODA_WRONGS.flatMap(([from, to]) => swapEnding(from, to)(right)),
    explain: () => '粵拼收 p、t、k，唔寫 b、d、g。',
    diagnoseParts: (_, final) => {
      if (!STOPPED_CODA_WRONG_PATTERN.test(final)) {
        return undefined;
      }
      const wrong = final.slice(-1);
      return { from: `-${stoppedCodaFromWrong.get(wrong)!}`, to: `-${wrong}` };
    },
  },
];

export const stoppedCodaToneRule: Rule = {
  kind: 'nonJyutping',
  part: 'tone',
  makeWrong: (right) =>
    wrongTonesMatching(right, isWrongStoppedToneForSyllable),
  explain: () => '收 p、t、k，通常係 1、3、6 聲。',
};

const runDirectChecks = (
  rules: readonly SchemeRule[],
  matchOf: (rule: SchemeRule) => DirectMatch | undefined,
): string | undefined => {
  for (const rule of rules) {
    const match = matchOf(rule);
    if (match) {
      return rule.explain(match.from, match.to);
    }
  }
  return undefined;
};

// Explains a non-Jyutping single letter (such as q, x or y). Pressing q alone
// could be starting Pinyin q- (c) or English qu- (kw/k), so suggest both.
export const explainUnusedLetter = (letter: string): string | undefined => {
  if (letter === 'q') {
    return '粵拼冇 q，試下用 c 或者 k。';
  }
  if (letter === 'y') {
    return yInitialRule.explain('j', 'y');
  }
  const match = nonJyutpingInitialPrefixes.find(({ to }) => to === letter);
  return match
    ? nonJyutpingInitialRule.explain(match.from, match.to)
    : undefined;
};

// Explains a non-Jyutping initial prefix at the start of an unfinished spelling
// (such as chaa or guaa when a player runs out of letter slots), without
// trailing period. Uses only initial-prefix raw checks so whole-syllable raw
// checks like syllabic mm/hm do not fire here.
export const explainNonJyutpingPrefix = (letters: string): string | undefined =>
  runDirectChecks(nonJyutpingInitialPrefixRules, (rule) =>
    rule.diagnoseRaw?.(letters.toLowerCase()),
  )?.replace(/。$/, '');

// Explains a wrong tone on a valid stopped-coda (-p/-t/-k) letter base
export const explainStoppedCodaTone = (
  letters: string,
  tone: string,
  validTones: readonly string[],
): string | undefined => {
  if (!isWrongStoppedCodaTone(letters, tone, validTones)) {
    return undefined;
  }
  const from = validTones
    .filter((t) => STOPPED_TONES.has(t))
    .sort()
    .join(' 或者 ');
  return stoppedCodaToneRule.explain(from, tone);
};

// Diagnoses a typed toneless letter string directly against the shared LSHK
// Jyutping scheme rules. Returns undefined for legal Jyutping and for
// valid-looking phonological gaps.
export const diagnoseNonJyutping = (rawLetters: string): string | undefined => {
  const letters = rawLetters.toLowerCase();
  if (!/^[a-z]+$/.test(letters)) {
    return undefined;
  }

  const rawHit = runDirectChecks(nonJyutpingLetterRules, (rule) =>
    rule.diagnoseRaw?.(letters),
  );
  if (rawHit) {
    return rawHit;
  }

  const { initial, final } = splitSyllable(`${letters}1`);
  return runDirectChecks(nonJyutpingLetterRules, (rule) =>
    rule.diagnoseParts?.(initial, final),
  );
};
