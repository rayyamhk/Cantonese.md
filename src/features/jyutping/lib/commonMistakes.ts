// The ways people often get a syllable wrong, each with why. It knows only the
// 粵拼 scheme: no character, data or game, so that any of them can use it.
//
// To add one, put a rule in the list below, at the end of its kind, with an
// example in the test. A rule goes from the right syllable to the wrong ones.
// It must never make the right one, nor a form that another rule makes: the
// tests try it on every syllable of the scheme.

import {
  joinParts,
  type Part,
  type Parts,
  splitSyllable,
} from './syllableParts';

export type MistakeKind =
  | 'nonJyutping' // Violates LSHK Jyutping itself (never legal in the scheme)
  | 'misread' // Legal Jyutping that readers commonly confuse with another form
  | 'lazySound' // 懶音: Hong Kong spoken mergers
  | 'hearing' // Other target-dependent confusions using legal Jyutping parts
  | 'closeTone' // Two tones that people mix up
  | 'tone'; // Any other wrong tone

export type Mistake = {
  kind: MistakeKind;
  from: string; // What the syllable has, such as j. No initial is empty.
  to: string; // What took its place, such as y
  explanation: string; // In Cantonese, such as 英文 y 嗰個音，粵拼寫 j。
};

// What a mistake makes of a syllable: the parts it changes, and how to name that
type Wrong = { parts: Partial<Parts>; from: string; to: string };

// A single part of a syllable, or 'letters' when initial and final move together
type RulePart = Part | 'letters';

type Rule = {
  kind: MistakeKind;
  part: RulePart;
  makeWrong: (right: Parts) => Wrong[];
  explain: (from: string, to: string) => string;
};

const isSyllabic = ({ initial, final }: Parts) =>
  initial === '' && (final === 'm' || final === 'ng');

const swapInitial =
  (wrongs: Record<string, string[]>) =>
  ({ initial }: Parts): Wrong[] =>
    (wrongs[initial] ?? []).map((to) => ({
      parts: { initial: to },
      from: initial,
      to,
    }));

// Swaps the letters of the final that match. The same letters may come in many
// finals, such as the a of both am and at.
const swapInFinal =
  (letters: RegExp, wrongs: string[]) =>
  ({ final }: Parts): Wrong[] => {
    const [from] = letters.exec(final) ?? [];
    return from
      ? wrongs.map((to) => ({
          parts: { final: final.replace(letters, to) },
          from,
          to,
        }))
      : [];
  };

const swapEnding =
  (from: string, to: string) =>
  (right: Parts): Wrong[] => {
    const [, vowel, ending] = /^([aeiouy]+)(.+)$/.exec(right.final) ?? [];
    return ending === from
      ? [{ parts: { final: vowel + to }, from: `-${from}`, to: `-${to}` }]
      : [];
  };

const notInJyutping = (from: string, to: string) =>
  `粵拼冇 ${to}，寫 ${from}。`;

// Shared LSHK Jyutping scheme-violation definitions. Each drives both the
// forward `nonJyutping` rules (for Practice, where the target syllable is
// known) and `diagnoseNonJyutping` (for Jyutdle, directly on typed letters).
const NON_JYUTPING_INITIALS: Record<string, string[]> = {
  z: ['zh', 'ts', 'ch', 'tz', 'dz', 'tsz'],
  c: ['ch', 'ts', 'q', 'tsz'],
  s: ['sh', 'x'],
};

const explainYInitial = () => '英文 y 嗰個音，粵拼寫 j。';
const explainGwKw = (from: string) => `${from} 係一個聲母，寫 w，唔寫 u。`;
const explainNoWBeforeU = () => '後面係 u，唔使加 w。';
const explainBareAa = () => '後面冇韻尾，一定寫 aa。';
const explainEoBeforeInt = (_: string, to: string) =>
  `i、n、t 前面寫 eo，唔寫 ${to}。`;
const explainOeBeforeNgK = () => 'ng、k 前面寫 oe。';
const explainBareOe = () => '後面冇韻尾，寫 oe。';
const explainYu = () => 'yu 係一個音，兩個字母都要寫。';
const explainJyu = () => 'j 同 yu 都要寫：jyu。';
const explainEi = () => '「飛」嗰個音，寫 ei。';
const explainI = () => '「詩」嗰個音，寫 i。';
const explainAi = () => '「米」嗰個音，寫 ai。';
const explainStoppedCodaLetters = () => '粵拼收 p、t、k，唔寫 b、d、g。';

const GW_KW_U_INITIALS: Record<string, string[]> = {
  gw: ['gu', 'ku', 'qu'],
  kw: ['ku', 'gu', 'qu'],
};
const GW_KW_U_PATTERN = /^(?:(?:gu|ku)(?:[ao]|e(?![nt]$)|i.)|qu[aeiou])/;
const GW_KW_BEFORE_U_FINALS = ['u', 'ui', 'un', 'ut'] as const;
const BARE_AA_WRONGS = ['a', 'ah', 'ar'] as const;
const EO_BEFORE_INT_WRONGS = ['oe', 'eu'] as const;
const OE_WRONGS = ['eo', 'eu'] as const;
const YU_WRONGS = ['ue', 'y', 'yue'] as const;
const BARE_YU_INITIALS = new Set(['c', 's', 'z']);
const JYU_WRONGS = ['yu', 'jy', 'y', 'yue'] as const;
const S_I_WRONGS = ['ze', 'z'] as const;
const STOPPED_CODA_WRONGS: ReadonlyArray<readonly [string, string]> = [
  ['p', 'b'],
  ['t', 'd'],
  ['k', 'g'],
];
const STOPPED_CODA_WRONG_PATTERN = new RegExp(
  `^[aeiouy]+[${STOPPED_CODA_WRONGS.map(([, to]) => to).join('')}]$`,
);

type NonJyutpingFinalSpec = {
  from: RegExp;
  fromLabel: string;
  to: readonly string[];
  syllabicOnly?: true;
  matchFinal?: RegExp;
};

const NON_JYUTPING_FINAL_SPECS: readonly NonJyutpingFinalSpec[] = [
  { from: /^ou$/, fromLabel: 'ou', to: ['ow', 'oh'] },
  { from: /^o$/, fromLabel: 'o', to: ['aw', 'or', 'oh'] },
  { from: /^ei$/, fromLabel: 'ei', to: ['ee', 'ay'] },
  { from: /^i$/, fromLabel: 'i', to: ['ee'] },
  {
    from: /^u(?=([intk]|ng)?$)/,
    fromLabel: 'u',
    to: ['oo'],
    matchFinal: /^oo(?:[intk]|ng)?$/,
  },
  { from: /^au$/, fromLabel: 'au', to: ['ow'] },
  { from: /^iu$/, fromLabel: 'iu', to: ['iew', 'ew'] },
  { from: /^eoi$/, fromLabel: 'eoi', to: ['eoy'] },
  { from: /^eon$/, fromLabel: 'eon', to: ['uen'] },
  { from: /^aai$/, fromLabel: 'aai', to: ['ay'] },
  { from: /^ai$/, fromLabel: 'ai', to: ['ay'] },
  { from: /^ei$/, fromLabel: 'ei', to: ['ey'] },
  { from: /^oi$/, fromLabel: 'oi', to: ['oy'] },
  { from: /^e$/, fromLabel: 'e', to: ['eh'] },
  { from: /^m$/, fromLabel: 'm', to: ['mm', 'hm'], syllabicOnly: true },
  // As in pinyin
  { from: /^aau$/, fromLabel: 'aau', to: ['ao'] },
  { from: /^au$/, fromLabel: 'au', to: ['ao'] },
  { from: /^ou$/, fromLabel: 'ou', to: ['ao'] },
  { from: /^iu$/, fromLabel: 'iu', to: ['iao'] },
  { from: /^in$/, fromLabel: 'in', to: ['ian'] },
  { from: /^o$/, fromLabel: 'o', to: ['uo'] },
];

const {
  exactNonJyutpingFinals,
  syllabicNonJyutpingFinals,
  patternNonJyutpingFinals,
} = (() => {
  const exactFroms = new Map<string, Set<string>>();
  const syllabicFroms = new Map<string, Set<string>>();
  const patterns: Array<{ match: RegExp; explanation: string }> = [];

  for (const spec of NON_JYUTPING_FINAL_SPECS) {
    if (spec.matchFinal) {
      for (const to of spec.to) {
        patterns.push({
          match: spec.matchFinal,
          explanation: notInJyutping(spec.fromLabel, to),
        });
      }
      continue;
    }
    const target = spec.syllabicOnly ? syllabicFroms : exactFroms;
    for (const to of spec.to) {
      let set = target.get(to);
      if (!set) {
        set = new Set();
        target.set(to, set);
      }
      set.add(spec.fromLabel);
    }
  }

  const toExplanations = (map: Map<string, Set<string>>) =>
    new Map(
      [...map.entries()].map(([to, fromSet]) => [
        to,
        notInJyutping([...fromSet].sort().join(' 或者 '), to),
      ]),
    );

  return {
    exactNonJyutpingFinals: toExplanations(exactFroms),
    syllabicNonJyutpingFinals: toExplanations(syllabicFroms),
    patternNonJyutpingFinals: patterns,
  };
})();

const NON_JYUTPING_INITIAL_PREFIXES: Array<{
  to: string;
  froms: string[];
  explain: (froms: string[]) => string;
  matches: (letters: string) => boolean;
}> = (() => {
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
  const entries = [...byWrong.entries()].map(([to, fromSet]) => {
    const froms = [...fromSet].sort();
    return {
      to,
      froms,
      explain: (matched: string[]) =>
        notInJyutping(matched.toSorted().join(' 或者 '), to),
      matches: (letters: string) => letters.startsWith(to),
    };
  });
  entries.push({
    to: 'y',
    froms: ['j'],
    explain: explainYInitial,
    matches: (letters: string) => /^y(?:[aeio]|u(?:k|ng)$)/.test(letters),
  });
  // Longest prefix first so tsz beats ts and ch beats c
  return entries.sort((a, b) => b.to.length - a.to.length);
})();

const saidAs = (from: string, to: string) => `好多人將 ${from} 讀成 ${to}。`;

// The initials with no puff of air, each with its partner that has one
const PUFFS: Record<string, string> = {
  b: 'p',
  d: 't',
  g: 'k',
  gw: 'kw',
  z: 'c',
};

const puffPairs = Object.fromEntries(
  Object.entries(PUFFS).flatMap(([without, withPuff]) => [
    [without, [withPuff]],
    [withPuff, [without]],
  ]),
);

const LONG_A = /^aa(?=.)/;
const SHORT_A = /^a(?=[^a])/;

// Swaps long aa ↔ short a in a final that has a coda (such as aan ↔ an)
export const swapVowelLength = (final: string): string | undefined =>
  LONG_A.test(final)
    ? final.replace(LONG_A, 'a')
    : SHORT_A.test(final)
      ? final.replace(SHORT_A, 'aa')
      : undefined;

const NL_INITIAL_PAIR = ['n', 'l'] as const;

const MANDARIN_CODA_PAIR = ['m', 'n'] as const;

const LAZY_CODA_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['ng', 'n'],
  ['k', 't'],
];

const ONE_WAY_CONFUSABLE_FINALS: ReadonlyArray<readonly [string, string]> = [
  ['eoi', 'ui'],
  ['eon', 'un'],
  ['eot', 'ut'],
  ['au', 'ou'], // As in pinyin, such as shou for 手
];

const TWO_WAY_CONFUSABLE_FINALS: ReadonlyArray<readonly [string, string]> = [
  ['ung', 'ong'],
  ['ing', 'eng'],
  ['ik', 'ek'],
];

// Sound contrast pairs that commonMistakes already knows, exported so other
// code (such as Jyutdle's minimal pairs) does not keep a second list.
export const SOUND_CONTRASTS = {
  aspiration: Object.entries(PUFFS) as ReadonlyArray<readonly [string, string]>,
  nl: [NL_INITIAL_PAIR] as ReadonlyArray<readonly [string, string]>,
  codas: [
    LAZY_CODA_PAIRS[0]!,
    MANDARIN_CODA_PAIR,
    LAZY_CODA_PAIRS[1]!,
  ] as ReadonlyArray<readonly [string, string]>,
  finals: [
    ...ONE_WAY_CONFUSABLE_FINALS,
    ...TWO_WAY_CONFUSABLE_FINALS,
  ] as ReadonlyArray<readonly [string, string]>,
} as const;

// Finals that people write as one another, each with a character everyone knows
const SOUNDS: Record<string, string> = {
  eoi: '水',
  ui: '杯',
  eon: '春',
  un: '門',
  eot: '出',
  ut: '活',
  ung: '風',
  ong: '方',
  ing: '英',
  eng: '鏡',
  ik: '色',
  ek: '石',
  au: '口',
  ou: '好',
  m: '唔',
  ng: '五',
};

const tellApart = (from: string, to: string) =>
  `「${SOUNDS[from]}」嗰個音寫 ${from}，「${SOUNDS[to]}」寫 ${to}。`;

const swapFinal =
  (wrongs: Record<string, string>) =>
  ({ final }: Parts): Wrong[] => {
    const to = wrongs[final];
    return to ? [{ parts: { final: to }, from: final, to }] : [];
  };

// Each tone with a character that everyone knows, all read si
export const TONE_EXAMPLES: Readonly<Record<string, string>> = {
  1: '詩',
  2: '史',
  3: '試',
  4: '時',
  5: '市',
  6: '事',
};

const ALL_TONES = Object.keys(TONE_EXAMPLES);

// The pairs that people mix up, and how to tell them apart
const CLOSE_TONES = [
  { pair: ['2', '5'], explanation: '2 升到高（史），5 升到中（市）。' },
  { pair: ['3', '6'], explanation: '3 係中（試），6 係低（事）。' },
  { pair: ['4', '6'], explanation: '4 最低（時），6 高少少（事）。' },
];

const findCloseTones = (from: string, to: string) =>
  CLOSE_TONES.find(({ pair }) => pair.includes(from) && pair.includes(to));

const STOPPED_CODA = /[ptk]$/;
const STOPPED_TONES = ['1', '3', '6'];
const STOPPED_TONE_EXPLANATION = '收 p、t、k，通常係 1、3、6 聲。';

const isStoppedToneParts = (right: Parts, to: string) =>
  STOPPED_CODA.test(right.final) &&
  STOPPED_TONES.includes(right.tone) &&
  !STOPPED_TONES.includes(to);

const isCloseToneParts = (right: Parts, to: string) => {
  if (!findCloseTones(right.tone, to)) {
    return false;
  }
  const isStopped = STOPPED_CODA.test(right.final);
  return (
    !isStopped ||
    (STOPPED_TONES.includes(right.tone) && STOPPED_TONES.includes(to))
  );
};

// Whether a wrong tone is explained by the stopped-coda rule rather than by
// naming the answer's tone
export const isStoppedToneMistake = (right: string, to: string): boolean =>
  isStoppedToneParts(splitSyllable(right), to);

const wrongTonesMatching = (
  right: Parts,
  matches: (right: Parts, to: string) => boolean,
): Wrong[] =>
  ALL_TONES.filter((tone) => tone !== right.tone && matches(right, tone)).map(
    (tone) => ({
      parts: { tone },
      from: right.tone,
      to: tone,
    }),
  );

const rules: Rule[] = [
  {
    kind: 'nonJyutping',
    part: 'initial',
    // The j of jyu goes with its yu, below
    makeWrong: (right) =>
      right.final.startsWith('yu') ? [] : swapInitial({ j: ['y'] })(right),
    explain: explainYInitial,
  },
  {
    kind: 'misread',
    part: 'initial',
    makeWrong: swapInitial({ z: ['j'] }),
    explain: () => '英文 j 嗰個音，粵拼寫 z。',
  },
  {
    kind: 'misread',
    part: 'initial',
    makeWrong: swapInitial({ g: ['j'] }),
    explain: () => '普通話讀 j 嘅字，廣東話好多讀 g。',
  },
  {
    kind: 'nonJyutping',
    part: 'initial',
    makeWrong: swapInitial(NON_JYUTPING_INITIALS),
    explain: notInJyutping,
  },
  {
    kind: 'hearing',
    part: 'initial',
    makeWrong: swapInitial(puffPairs),
    explain: (from, to) => {
      const [without, withPuff] = PUFFS[from] ? [from, to] : [to, from];
      return `${without} 唔噴氣，${withPuff} 噴氣。`;
    },
  },
  {
    kind: 'nonJyutping',
    part: 'initial',
    // Skip gu/ku before bare i, where gu+i would spell the legal syllable gui
    makeWrong: (right) =>
      right.final === 'i'
        ? swapInitial({ gw: ['qu'], kw: ['qu'] })(right)
        : swapInitial(GW_KW_U_INITIALS)(right),
    explain: explainGwKw,
  },
  {
    kind: 'nonJyutping',
    part: 'initial',
    makeWrong: (right) =>
      (GW_KW_BEFORE_U_FINALS as readonly string[]).includes(right.final)
        ? swapInitial({ g: ['gw', 'kw'], k: ['kw'] })(right)
        : [],
    explain: explainNoWBeforeU,
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: swapInFinal(/^aa$/, [...BARE_AA_WRONGS]),
    explain: explainBareAa,
  },
  {
    kind: 'misread',
    part: 'final',
    makeWrong: (right) => [
      ...swapInFinal(LONG_A, ['a'])(right),
      ...swapInFinal(SHORT_A, ['aa'])(right),
    ],
    explain: () => 'aa 長（三），a 短（心）。',
  },
  {
    kind: 'hearing',
    part: 'final',
    makeWrong: swapInFinal(/^a(?=[mnptk])/, ['u']),
    explain: () => '英文 sum 嗰個 u，粵拼寫 a。',
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: swapInFinal(/^eo(?=[int]$)/, [...EO_BEFORE_INT_WRONGS]),
    explain: explainEoBeforeInt,
  },
  {
    kind: 'misread',
    part: 'final',
    makeWrong: swapFinal(
      Object.fromEntries([
        ...ONE_WAY_CONFUSABLE_FINALS,
        ...TWO_WAY_CONFUSABLE_FINALS.flatMap(([a, b]) => [
          [a, b],
          [b, a],
        ]),
      ]),
    ),
    explain: tellApart,
  },
  {
    kind: 'hearing',
    part: 'final',
    makeWrong: (right) =>
      isSyllabic(right) ? swapFinal({ m: 'ng' })(right) : [],
    explain: tellApart,
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: swapInFinal(/^oe(?=ng|k)/, [...OE_WRONGS]),
    explain: explainOeBeforeNgK,
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: swapInFinal(/^oe$/, [...OE_WRONGS]),
    explain: explainBareOe,
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: (right) =>
      right.initial === 'j' ? [] : swapInFinal(/^yu/, [...YU_WRONGS])(right),
    explain: explainYu,
  },
  {
    kind: 'hearing',
    part: 'final',
    makeWrong: (right) =>
      right.initial === 'j' ? [] : swapInFinal(/^yu/, ['u'])(right),
    explain: explainYu,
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
    explain: explainJyu,
  },
  {
    kind: 'hearing',
    part: 'letters',
    makeWrong: ({ initial, final }) =>
      initial === 'j' && final.startsWith('yu')
        ? [
            {
              parts: { initial: '', final: final.replace('yu', 'ju') },
              from: 'jyu',
              to: 'ju',
            },
          ]
        : [],
    explain: explainJyu,
  },
  {
    kind: 'hearing',
    part: 'final',
    makeWrong: swapInFinal(/^ou$/, ['o']),
    explain: () => '「高」嗰個音，寫 ou。',
  },
  {
    kind: 'hearing',
    part: 'final',
    makeWrong: swapInFinal(/^o$/, ['ou']),
    explain: () => '「波」嗰個音，寫 o。',
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: swapInFinal(/^ei$/, ['ie']),
    explain: explainEi,
  },
  {
    kind: 'hearing',
    part: 'final',
    makeWrong: swapInFinal(/^ei$/, ['i', 'ai']),
    explain: explainEi,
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
    explain: explainI,
  },
  {
    kind: 'hearing',
    part: 'final',
    makeWrong: swapInFinal(/^i$/, ['ei']),
    explain: explainI,
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: (right) =>
      NON_JYUTPING_FINAL_SPECS.flatMap(({ from, to, syllabicOnly }) =>
        syllabicOnly && !isSyllabic(right)
          ? []
          : swapInFinal(from, [...to])(right),
      ),
    explain: notInJyutping,
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: swapInFinal(/^ai$/, ['y']),
    explain: explainAi,
  },
  {
    // From Mandarin, which has no -m. It isn't one of Hong Kong's 懶音.
    kind: 'hearing',
    part: 'final',
    makeWrong: swapEnding(...MANDARIN_CODA_PAIR),
    explain: () => '收 m 要合埋嘴（三），收 n 唔使（山）。',
  },
  {
    kind: 'nonJyutping',
    part: 'final',
    makeWrong: (right) =>
      STOPPED_CODA_WRONGS.flatMap(([from, to]) => swapEnding(from, to)(right)),
    explain: explainStoppedCodaLetters,
  },
  {
    kind: 'hearing',
    part: 'final',
    makeWrong: ({ final }) => {
      const [, vowel, ending] = /^(.+)([ptk])$/.exec(final) ?? [];
      return vowel && ending
        ? // A short a left alone is often written aa, as in jaa for 一
          (vowel === 'a' ? ['a', 'aa'] : [vowel]).map((to) => ({
            parts: { final: to },
            from: `-${ending}`,
            to: '',
          }))
        : [];
    },
    explain: (from) => `收尾有個短促嘅 ${from.replaceAll('-', '')}，要寫埋。`,
  },
  // 懶音, as To, McLeod and Cheung (2015) found speakers in Hong Kong say it.
  // Those who can't tell n from l also write n for l.
  {
    kind: 'lazySound',
    part: 'initial',
    makeWrong: swapInitial({
      [NL_INITIAL_PAIR[0]]: [NL_INITIAL_PAIR[1]],
      [NL_INITIAL_PAIR[1]]: [NL_INITIAL_PAIR[0]],
    }),
    explain: saidAs,
  },
  {
    kind: 'lazySound',
    part: 'initial',
    makeWrong: swapInitial({ ng: [''] }),
    explain: (from) => `好多人漏咗 ${from}。`,
  },
  {
    kind: 'lazySound',
    part: 'initial',
    makeWrong: (right) =>
      isSyllabic(right) ? [] : swapInitial({ '': ['ng'] })(right),
    explain: (_, to) => `好多人喺前面加咗 ${to}。`,
  },
  {
    kind: 'lazySound',
    part: 'initial',
    makeWrong: (right) =>
      right.final.startsWith('o')
        ? swapInitial({ gw: ['g'], kw: ['k'] })(right)
        : [],
    explain: saidAs,
  },
  {
    kind: 'lazySound',
    part: 'final',
    makeWrong: (right) =>
      isSyllabic(right) ? swapInFinal(/^ng$/, ['m'])(right) : [],
    explain: saidAs,
  },
  {
    kind: 'lazySound',
    part: 'final',
    makeWrong: (right) =>
      LAZY_CODA_PAIRS.flatMap(([a, b]) => [
        ...swapEnding(a, b)(right),
        ...swapEnding(b, a)(right),
      ]),
    explain: saidAs,
  },
  // Tone rules partition the 5 wrong tones of every syllable:
  // stopped-coda violation > close tone pair > any other wrong tone.
  {
    kind: 'nonJyutping',
    part: 'tone',
    makeWrong: (right) => wrongTonesMatching(right, isStoppedToneParts),
    explain: () => STOPPED_TONE_EXPLANATION,
  },
  {
    kind: 'closeTone',
    part: 'tone',
    makeWrong: (right) =>
      wrongTonesMatching(
        right,
        (parts, to) =>
          !isStoppedToneParts(parts, to) && isCloseToneParts(parts, to),
      ),
    explain: (from, to) => findCloseTones(from, to)!.explanation,
  },
  {
    kind: 'tone',
    part: 'tone',
    makeWrong: (right) =>
      wrongTonesMatching(
        right,
        (parts, to) =>
          !isStoppedToneParts(parts, to) && !isCloseToneParts(parts, to),
      ),
    explain: (from) => `同「${TONE_EXAMPLES[from]}」一樣，係第 ${from} 聲。`,
  },
];

type MadeWrong = { part: RulePart; parts: Partial<Parts>; mistake: Mistake };

const makeWrongs = (right: Parts, selected = rules): MadeWrong[] =>
  selected.flatMap(({ kind, part, makeWrong, explain }) =>
    makeWrong(right).map(({ parts, from, to }) => ({
      part,
      parts,
      mistake: { kind, from, to, explanation: explain(from, to) },
    })),
  );

// A wrong form of a syllable, and the mistake that makes it
export type MistakenForm = { form: string; mistake: Mistake };

const toForm =
  (right: Parts) =>
  ({ parts, mistake }: MadeWrong): MistakenForm => ({
    form: joinParts({ ...right, ...parts }),
    mistake,
  });

// What each mistake of these kinds would make of a well-formed syllable
export const findMistakenForms = (
  right: string,
  kinds: MistakeKind[],
): MistakenForm[] => {
  const parts = splitSyllable(right);
  const selected = rules.filter(({ kind }) => kinds.includes(kind));
  return makeWrongs(parts, selected).map(toForm(parts));
};

const letterRules = rules.filter(({ part }) => part !== 'tone');
const toneRules = rules.filter(({ part }) => part === 'tone');

// The one mistake that explains all the letters, or else one in the initial and
// one in the final that do together
const explainLetters = (letters: string, right: Parts): Mistake[] => {
  const makes = (parts: Partial<Parts>) =>
    joinParts({ ...right, ...parts, tone: '' }) === letters;
  if (makes({})) {
    return [];
  }

  const wrongs = makeWrongs(right, letterRules);
  const one = wrongs.find(({ parts }) => makes(parts));
  if (one) {
    return [one.mistake];
  }

  const inInitial = wrongs.filter(({ part }) => part === 'initial');
  const inFinal = wrongs.filter(({ part }) => part === 'final');
  for (const first of inInitial) {
    const second = inFinal.find(({ parts }) =>
      makes({ ...first.parts, ...parts }),
    );
    if (second) {
      return [first.mistake, second.mistake];
    }
  }
  return [];
};

const explainTone = (tone: string, right: Parts): Mistake[] => {
  if (!tone || tone === right.tone) {
    return [];
  }
  const match = makeWrongs(right, toneRules).find(
    ({ parts }) => parts.tone === tone,
  );
  return match ? [match.mistake] : [];
};

// Why what was typed is not the right syllable: the letters first, then the
// tone. The right one is well formed, and what was typed may be anything. It
// leaves out what no rule explains, so finding none doesn't make it right.
export const findMistakes = (typed: string, right: string): Mistake[] => {
  const [, letters, tone] = /^([a-z]+)([1-6]?)$/.exec(typed) ?? [];
  if (!letters) {
    return [];
  }
  const parts = splitSyllable(right);
  return [...explainLetters(letters, parts), ...explainTone(tone ?? '', parts)];
};

// Explains how a close syllable differs from the right one: its letters are the
// same, or common mistakes explain how they differ. A tone alone explains
// nothing when the letters differ in a way no rule explains.
export const explainCloseSyllable = (
  typed: string,
  right: string,
): Mistake[] => {
  const [, letters, tone] = /^([a-z]+)([1-6]?)$/.exec(typed) ?? [];
  if (!letters) {
    return [];
  }
  const parts = splitSyllable(right);
  const sameLetters = letters === right.slice(0, -1);
  const letterMistakes = sameLetters ? [] : explainLetters(letters, parts);
  if (!sameLetters && letterMistakes.length === 0) {
    return [];
  }
  return [...letterMistakes, ...explainTone(tone ?? '', parts)];
};

// Explains a non-Jyutping single letter (such as q or x) using commonMistakes.
// Pressing q alone could be starting Pinyin q- (c) or English qu- (kw/k), so
// suggest both c and k.
export const explainUnusedLetter = (letter: string): string | undefined => {
  if (letter === 'q') {
    return '粵拼冇 q，試下用 c 或者 k。';
  }
  const entry = NON_JYUTPING_INITIAL_PREFIXES.find(({ to }) => to === letter);
  return entry ? entry.explain(entry.froms) : undefined;
};

// Explains a non-Jyutping prefix at the start of an unfinished spelling (such
// as chaa when a player runs out of letter slots), without trailing period.
export const explainNonJyutpingPrefix = (
  letters: string,
): string | undefined => {
  const entry = NON_JYUTPING_INITIAL_PREFIXES.find(({ matches }) =>
    matches(letters),
  );
  return entry ? entry.explain(entry.froms).replace(/。$/, '') : undefined;
};

// Explains a wrong tone on a valid stopped-coda (-p/-t/-k) letter base
export const explainStoppedCodaTone = (
  letters: string,
  tone: string,
  validTones: readonly string[],
): string | undefined => {
  if (
    STOPPED_CODA.test(letters) &&
    !STOPPED_TONES.includes(tone) &&
    validTones.some((t) => STOPPED_TONES.includes(t))
  ) {
    return STOPPED_TONE_EXPLANATION;
  }
  return undefined;
};

// Diagnoses a typed toneless letter string directly against the shared LSHK
// Jyutping scheme-violation definitions, without inverting a dictionary or
// knowing any target syllable. Returns undefined for legal Jyutping and for
// valid-looking phonological gaps.
export const diagnoseNonJyutping = (rawLetters: string): string | undefined => {
  const letters = rawLetters.toLowerCase();
  if (!/^[a-z]+$/.test(letters)) {
    return undefined;
  }

  // 1. Non-Jyutping initial patterns (check gu/ku/qu+vowel before single-letter q)
  if (GW_KW_U_PATTERN.test(letters)) {
    return explainGwKw(Object.keys(GW_KW_U_INITIALS).sort().join(' 或者 '));
  }
  const badPrefix = NON_JYUTPING_INITIAL_PREFIXES.find(({ matches }) =>
    matches(letters),
  );
  if (badPrefix) {
    return badPrefix.explain(badPrefix.froms);
  }

  // 2. Whole-syllable syllabic-nasal mistakes (mm, hm) before splitting initials
  const syllabicHint = syllabicNonJyutpingFinals.get(letters);
  if (syllabicHint) {
    return syllabicHint;
  }

  // 3. Split off any legal Jyutping initial and inspect the combination / final
  const { initial, final } = splitSyllable(`${letters}1`);

  if (
    (initial === 'gw' || initial === 'kw') &&
    (GW_KW_BEFORE_U_FINALS as readonly string[]).includes(final)
  ) {
    return explainNoWBeforeU();
  }
  if ((BARE_AA_WRONGS as readonly string[]).includes(final)) {
    return explainBareAa();
  }
  const eoIntMatch = /^(oe|eu)[int]$/.exec(final);
  if (eoIntMatch) {
    return explainEoBeforeInt('eo', eoIntMatch[1]!);
  }
  if (/^(?:eo|eu)(?:ng|k)$/.test(final)) {
    return explainOeBeforeNgK();
  }
  if ((OE_WRONGS as readonly string[]).includes(final)) {
    return explainBareOe();
  }
  if (
    (initial === '' && /^(?:yu|y|yue)[nt]?$/.test(final)) ||
    (initial === 'j' && /^y[nt]?$/.test(final))
  ) {
    return explainJyu();
  }
  if (
    initial !== '' &&
    initial !== 'j' &&
    (final === 'y'
      ? BARE_YU_INITIALS.has(initial)
      : /^(?:ue|yue)[nt]?$|^y[nt]$/.test(final))
  ) {
    return explainYu();
  }
  if (final === 'ie') {
    return notInJyutping('ei 或者 i', 'ie');
  }
  if (initial === 's' && (S_I_WRONGS as readonly string[]).includes(final)) {
    return explainI();
  }
  const exactFinalHint = exactNonJyutpingFinals.get(final);
  if (exactFinalHint) {
    return exactFinalHint;
  }
  const patternFinalHint = patternNonJyutpingFinals.find(({ match }) =>
    match.test(final),
  );
  if (patternFinalHint) {
    return patternFinalHint.explanation;
  }
  if (final === 'y') {
    return explainAi();
  }
  if (STOPPED_CODA_WRONG_PATTERN.test(final)) {
    return explainStoppedCodaLetters();
  }

  return undefined;
};
