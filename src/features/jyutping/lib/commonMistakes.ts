// The ways people often get a syllable wrong, each with why. It knows only the
// 粵拼 scheme: no character, data or game, so that any of them can use it.
//
// To add one, put a rule in the list below, at the end of its kind, with an
// example in the test. A rule goes from the right syllable to the wrong ones.
// It must never make the right one, nor a form that another rule makes: the
// tests try it on every syllable of the scheme.

import { joinParts, type Parts, splitSyllable } from './syllableParts';

export type MistakeKind =
  | 'spelling' // The sound is right, but written another way
  | 'sound' // 懶音: the sound is said another way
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

type Rule = {
  kind: MistakeKind;
  makeWrong: (right: Parts) => Wrong[];
  explain: (from: string, to: string) => string;
  // Someone reading the wrong form, rather than typing it, may take it for the
  // right one, as jau2 for 走 zau2. The wrong form must be 粵拼 too.
  isMisread?: true;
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

// Initials spelt with letters outside Jyutping, used both by letterRules and
// to advise on unfinished prefixes / unused letters without a second list.
const NON_JYUTPING_INITIALS: Record<string, string[]> = {
  z: ['zh', 'ts', 'ch', 'tz', 'dz', 'tsz'],
  c: ['ch', 'ts', 'q', 'tsz'],
  s: ['sh', 'x'],
};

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
    explain: () => '英文 y 嗰個音，粵拼寫 j。',
    matches: (letters: string) => /^y(?!u)/.test(letters),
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
// code (such as 粵拼Wordle's minimal pairs) does not keep a second list.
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

const letterRules: Rule[] = [
  {
    kind: 'spelling',
    // The j of jyu goes with its yu, below
    makeWrong: (right) =>
      right.final.startsWith('yu') ? [] : swapInitial({ j: ['y'] })(right),
    explain: () => '英文 y 嗰個音，粵拼寫 j。',
  },
  {
    kind: 'spelling',
    makeWrong: swapInitial({ z: ['j'] }),
    explain: () => '英文 j 嗰個音，粵拼寫 z。',
    isMisread: true,
  },
  {
    kind: 'spelling',
    makeWrong: swapInitial({ g: ['j'] }),
    explain: () => '普通話讀 j 嘅字，廣東話好多讀 g。',
    isMisread: true,
  },
  {
    kind: 'spelling',
    makeWrong: swapInitial(NON_JYUTPING_INITIALS),
    explain: notInJyutping,
  },
  {
    kind: 'spelling',
    makeWrong: swapInitial(puffPairs),
    explain: (from, to) => {
      const [without, withPuff] = PUFFS[from] ? [from, to] : [to, from];
      return `${without} 唔噴氣，${withPuff} 噴氣。`;
    },
  },
  {
    kind: 'spelling',
    makeWrong: swapInitial({ gw: ['gu', 'ku', 'qu'], kw: ['ku', 'gu', 'qu'] }),
    explain: (from) => `${from} 係一個聲母，寫 w，唔寫 u。`,
  },
  {
    kind: 'spelling',
    makeWrong: (right) =>
      ['u', 'ui', 'un', 'ut'].includes(right.final)
        ? swapInitial({ g: ['gw', 'kw'], k: ['kw'] })(right)
        : [],
    explain: () => '後面係 u，唔使加 w。',
  },
  {
    kind: 'spelling',
    makeWrong: swapInFinal(/^aa$/, ['a', 'ah', 'ar']),
    explain: () => '後面冇韻尾，一定寫 aa。',
  },
  {
    kind: 'spelling',
    makeWrong: (right) => [
      ...swapInFinal(LONG_A, ['a'])(right),
      ...swapInFinal(SHORT_A, ['aa'])(right),
    ],
    explain: () => 'aa 長（三），a 短（心）。',
    isMisread: true,
  },
  {
    kind: 'spelling',
    makeWrong: swapInFinal(/^a(?=[mnptk])/, ['u']),
    explain: () => '英文 sum 嗰個 u，粵拼寫 a。',
  },
  {
    kind: 'spelling',
    makeWrong: swapInFinal(/^eo(?=[int]$)/, ['oe', 'eu']),
    explain: (_, to) => `i、n、t 前面寫 eo，唔寫 ${to}。`,
  },
  {
    kind: 'spelling',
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
    isMisread: true,
  },
  {
    kind: 'spelling',
    makeWrong: swapFinal({ m: 'ng' }),
    explain: tellApart,
  },
  {
    kind: 'spelling',
    makeWrong: swapInFinal(/^oe(?=ng|k)/, ['eo', 'eu']),
    explain: () => 'ng、k 前面寫 oe。',
  },
  {
    kind: 'spelling',
    makeWrong: swapInFinal(/^oe$/, ['eo', 'eu']),
    explain: () => '後面冇韻尾，寫 oe。',
  },
  {
    kind: 'spelling',
    makeWrong: (right) =>
      right.initial === 'j'
        ? []
        : swapInFinal(/^yu/, ['u', 'ue', 'y', 'yue'])(right),
    explain: () => 'yu 係一個音，兩個字母都要寫。',
  },
  {
    kind: 'spelling',
    // The j and the yu run together, so it changes both parts
    makeWrong: ({ initial, final }) =>
      initial === 'j' && final.startsWith('yu')
        ? ['yu', 'ju', 'jy', 'y', 'yue'].map((to) => ({
            parts: { initial: '', final: final.replace('yu', to) },
            from: 'jyu',
            to,
          }))
        : [],
    explain: () => 'j 同 yu 都要寫：jyu。',
  },
  {
    kind: 'spelling',
    makeWrong: swapInFinal(/^ou$/, ['o']),
    explain: () => '「高」嗰個音，寫 ou。',
  },
  {
    kind: 'spelling',
    makeWrong: swapInFinal(/^o$/, ['ou']),
    explain: () => '「波」嗰個音，寫 o。',
  },
  {
    kind: 'spelling',
    makeWrong: swapInFinal(/^ei$/, ['i', 'ai', 'ie']),
    explain: () => '「飛」嗰個音，寫 ei。',
  },
  {
    kind: 'spelling',
    makeWrong: swapInFinal(/^i$/, ['ei', 'ie', 'ze', 'z']),
    explain: () => '「詩」嗰個音，寫 i。',
  },
  {
    kind: 'spelling',
    makeWrong: (right) => [
      ...swapInFinal(/^ou$/, ['ow', 'oh'])(right),
      ...swapInFinal(/^o$/, ['aw', 'or', 'oh'])(right),
      ...swapInFinal(/^ei$/, ['ee', 'ay'])(right),
      ...swapInFinal(/^i$/, ['ee'])(right),
      ...swapInFinal(/^u(?=([intk]|ng)?$)/, ['oo'])(right),
      ...swapInFinal(/^au$/, ['ow'])(right),
      ...swapInFinal(/^iu$/, ['iew', 'ew'])(right),
      ...swapInFinal(/^eoi$/, ['eoy'])(right),
      ...swapInFinal(/^eon$/, ['uen'])(right),
      ...swapInFinal(/^a?ai$/, ['ay'])(right),
      ...swapInFinal(/^ei$/, ['ey'])(right),
      ...swapInFinal(/^oi$/, ['oy'])(right),
      ...swapInFinal(/^e$/, ['eh'])(right),
      ...swapInFinal(/^m$/, ['mm', 'hm'])(right),
      // As in pinyin
      ...swapInFinal(/^(aau|au|ou)$/, ['ao'])(right),
      ...swapInFinal(/^iu$/, ['iao'])(right),
      ...swapInFinal(/^in$/, ['ian'])(right),
      ...swapInFinal(/^o$/, ['uo'])(right),
    ],
    explain: notInJyutping,
  },
  {
    kind: 'spelling',
    makeWrong: swapInFinal(/^ai$/, ['y']),
    explain: () => '「米」嗰個音，寫 ai。',
  },
  {
    // From Mandarin, which has no -m. It isn't one of Hong Kong's 懶音.
    kind: 'spelling',
    makeWrong: swapEnding(...MANDARIN_CODA_PAIR),
    explain: () => '收 m 要合埋嘴（三），收 n 唔使（山）。',
  },
  {
    kind: 'spelling',
    makeWrong: (right) => [
      ...swapEnding('p', 'b')(right),
      ...swapEnding('t', 'd')(right),
      ...swapEnding('k', 'g')(right),
    ],
    explain: () => '粵拼收 p、t、k，唔寫 b、d、g。',
  },
  {
    kind: 'spelling',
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
    kind: 'sound',
    makeWrong: swapInitial({
      [NL_INITIAL_PAIR[0]]: [NL_INITIAL_PAIR[1]],
      [NL_INITIAL_PAIR[1]]: [NL_INITIAL_PAIR[0]],
    }),
    explain: saidAs,
  },
  {
    kind: 'sound',
    makeWrong: swapInitial({ ng: [''] }),
    explain: (from) => `好多人漏咗 ${from}。`,
  },
  {
    kind: 'sound',
    makeWrong: (right) =>
      isSyllabic(right) ? [] : swapInitial({ '': ['ng'] })(right),
    explain: (_, to) => `好多人喺前面加咗 ${to}。`,
  },
  {
    kind: 'sound',
    makeWrong: (right) =>
      right.final.startsWith('o')
        ? swapInitial({ gw: ['g'], kw: ['k'] })(right)
        : [],
    explain: saidAs,
  },
  {
    kind: 'sound',
    makeWrong: (right) =>
      isSyllabic(right) ? swapInFinal(/^ng$/, ['m'])(right) : [],
    explain: saidAs,
  },
  {
    kind: 'sound',
    makeWrong: (right) =>
      LAZY_CODA_PAIRS.flatMap(([a, b]) => [
        ...swapEnding(a, b)(right),
        ...swapEnding(b, a)(right),
      ]),
    explain: saidAs,
  },
];

// Each tone with a character that everyone knows, all read si
export const TONE_EXAMPLES: Readonly<Record<string, string>> = {
  1: '詩',
  2: '史',
  3: '試',
  4: '時',
  5: '市',
  6: '事',
};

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

// Whether a wrong tone is explained by the stopped-coda rule rather than by
// naming the answer's tone
export const isStoppedToneMistake = (right: string, to: string): boolean =>
  isStoppedToneParts(splitSyllable(right), to);

// Why a tone is wrong. The first that fits explains it, so every wrong tone has
// just one explanation.
const describeWrongTone = (right: Parts, to: string): Mistake => {
  const from = right.tone;
  // A syllable that ends in -p, -t or -k takes 1, 3 or 6, unless changed to 2
  const isStopped = STOPPED_CODA.test(right.final);
  const fitsStop = (tone: string) => STOPPED_TONES.includes(tone);
  if (isStoppedToneParts(right, to)) {
    return { kind: 'tone', from, to, explanation: STOPPED_TONE_EXPLANATION };
  }
  const close = findCloseTones(from, to);
  if (close && (!isStopped || (fitsStop(from) && fitsStop(to)))) {
    return { kind: 'closeTone', from, to, explanation: close.explanation };
  }
  const explanation = `同「${TONE_EXAMPLES[from]}」一樣，係第 ${from} 聲。`;
  return { kind: 'tone', from, to, explanation };
};

type MadeWrong = { parts: Partial<Parts>; mistake: Mistake };

const makeWrongLetters = (right: Parts, rules = letterRules): MadeWrong[] =>
  rules.flatMap(({ kind, makeWrong, explain }) =>
    makeWrong(right).map(({ parts, from, to }) => ({
      parts,
      mistake: { kind, from, to, explanation: explain(from, to) },
    })),
  );

const makeWrongTones = (right: Parts): MadeWrong[] =>
  Object.keys(TONE_EXAMPLES)
    .filter((tone) => tone !== right.tone)
    .map((tone) => ({
      parts: { tone },
      mistake: describeWrongTone(right, tone),
    }));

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
  return [...makeWrongLetters(parts), ...makeWrongTones(parts)]
    .filter(({ mistake }) => kinds.includes(mistake.kind))
    .map(toForm(parts));
};

const misreadRules = letterRules.filter(({ isMisread }) => isMisread);

// The other 粵拼 that a reader may take for a well-formed syllable's
export const findMisreadForms = (right: string): MistakenForm[] => {
  const parts = splitSyllable(right);
  return makeWrongLetters(parts, misreadRules).map(toForm(parts));
};

// The one mistake that explains all the letters, or else one in the initial and
// one in the final that do together
const explainLetters = (letters: string, right: Parts): Mistake[] => {
  const makes = (parts: Partial<Parts>) =>
    joinParts({ ...right, ...parts, tone: '' }) === letters;
  if (makes({})) {
    return [];
  }

  const wrongs = makeWrongLetters(right);
  const one = wrongs.find(({ parts }) => makes(parts));
  if (one) {
    return [one.mistake];
  }

  const inInitial = wrongs.filter(({ parts }) => parts.final === undefined);
  const inFinal = wrongs.filter(({ parts }) => parts.initial === undefined);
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

// Why what was typed is not the right syllable: the letters first, then the
// tone. The right one is well formed, and what was typed may be anything. It
// leaves out what no rule explains, so finding none doesn't make it right.
export const findMistakes = (typed: string, right: string): Mistake[] => {
  const [, letters, tone] = /^([a-z]+)([1-6]?)$/.exec(typed) ?? [];
  if (!letters) {
    return [];
  }
  const parts = splitSyllable(right);
  const isToneWrong = tone && tone !== parts.tone;
  return [
    ...explainLetters(letters, parts),
    ...(isToneWrong ? [describeWrongTone(parts, tone)] : []),
  ];
};

// Explains how a close syllable differs from the right one: its letters are the
// same, or common mistakes explain how they differ. A tone alone explains
// nothing when the letters differ in a way no rule explains.
export const explainCloseSyllable = (
  typed: string,
  right: string,
): Mistake[] => {
  const mistakes = findMistakes(typed, right);
  const isClose =
    typed.slice(0, -1) === right.slice(0, -1) ||
    mistakes.some(({ kind }) => kind === 'spelling' || kind === 'sound');
  return isClose ? mistakes : [];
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

type SpellingMatch = {
  ruleIndex: number;
  base: string;
  to: string;
  from: string;
  explanation: string;
};

type SpellingHinterOptions = {
  validSyllables?: ReadonlySet<string>;
  shownSyllables?: ReadonlySet<string>;
};

const spellingRules = letterRules
  .map((rule, ruleIndex) => ({ rule, ruleIndex }))
  .filter(({ rule }) => rule.kind === 'spelling');

// Builds an order-independent spelling hinter over valid Jyutping letter bases.
// When a tone is given, it prefers the first rule leading to a syllable with
// that tone that has a shown character, then any accepted reading with that
// tone, before falling back to all bases; once a rule is chosen, every letter
// that mistake could stand for is still named regardless of tone.
export const createSpellingHinter = (
  validBases: ReadonlySet<string>,
  options: SpellingHinterOptions = {},
) => {
  const { validSyllables, shownSyllables } = options;
  const sortedBases = [...validBases].sort();
  const byWrong = new Map<string, SpellingMatch[]>();
  const finalWrongBases = new Set<string>();

  for (const base of sortedBases) {
    const parts = splitSyllable(`${base}1`);
    for (const { rule, ruleIndex } of spellingRules) {
      for (const wrong of rule.makeWrong(parts)) {
        const wrongLetters = joinParts({ ...parts, ...wrong.parts, tone: '' });
        if (validBases.has(wrongLetters)) {
          continue;
        }
        let list = byWrong.get(wrongLetters);
        if (!list) {
          list = [];
          byWrong.set(wrongLetters, list);
        }
        list.push({
          ruleIndex,
          base,
          to: wrong.to,
          from: wrong.from,
          explanation: rule.explain(wrong.from, wrong.to),
        });
        if (
          wrong.parts.initial === undefined &&
          wrong.parts.final !== undefined
        ) {
          finalWrongBases.add(wrongLetters);
        }
      }
    }
  }

  const chooseRuleIndex = (matches: SpellingMatch[], tone?: string): number => {
    if (tone && validSyllables) {
      if (shownSyllables) {
        const shown = matches.filter((m) => {
          const syllable = `${m.base}${tone}`;
          return validSyllables.has(syllable) && shownSyllables.has(syllable);
        });
        if (shown.length > 0) {
          return Math.min(...shown.map((m) => m.ruleIndex));
        }
      }
      const accepted = matches.filter((m) =>
        validSyllables.has(`${m.base}${tone}`),
      );
      if (accepted.length > 0) {
        return Math.min(...accepted.map((m) => m.ruleIndex));
      }
    }
    return Math.min(...matches.map((m) => m.ruleIndex));
  };

  const formatMatches = (matches: SpellingMatch[], tone?: string): string => {
    const bestRuleIndex = chooseRuleIndex(matches, tone);
    const best = matches.filter((m) => m.ruleIndex === bestRuleIndex);
    const { to, explanation } = best[0]!;
    const froms = [...new Set(best.map((m) => m.from))].sort();
    if (froms.length <= 1) {
      return explanation;
    }
    const rule = letterRules[bestRuleIndex]!;
    return rule.explain(froms.join(' 或者 '), to);
  };

  return (rawLetters: string, tone?: string): string | undefined => {
    const letters = rawLetters.toLowerCase();
    const direct = byWrong.get(letters);
    if (direct && direct.length > 0) {
      return formatMatches(direct, tone);
    }

    // Two-mistake fallback: non-Jyutping initial + one final spelling mistake
    // (e.g. cheung → coeng/zoeng, sheung → soeng, shui → seoi, cha → caa/zaa)
    for (const prefix of NON_JYUTPING_INITIAL_PREFIXES) {
      if (!prefix.matches(letters)) {
        continue;
      }
      const rest = letters.slice(prefix.to.length);
      const matchedFroms = prefix.froms.filter((from) => {
        const candidate = `${from}${rest}`;
        return validBases.has(candidate) || finalWrongBases.has(candidate);
      });
      if (matchedFroms.length > 0) {
        return prefix.explain(matchedFroms);
      }
    }

    return undefined;
  };
};
