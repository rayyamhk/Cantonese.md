// The ways people often get a syllable wrong, each with why. It knows only the
// 粵拼 scheme: no character, data or game, so that any of them can use it.
//
// Context-free LSHK scheme violations live in nonJyutping.ts; this file adds
// the target-relative rules (misread, hearing, lazySound, closeTone, tone) and
// combines them under one unified Rule list. A rule goes from the right
// syllable to the wrong ones, and must never make the right one nor duplicate
// another rule: commonMistakes.test.ts checks every syllable of the scheme.

import {
  isStopped,
  joinParts,
  type Parts,
  splitFinal,
  splitSyllable,
  TONES,
} from '../syllableParts';
import {
  isWrongStoppedToneForSyllable,
  nonJyutpingLetterRules,
  STOPPED_TONES,
  stoppedCodaToneRule,
} from './nonJyutping';
import {
  isSyllabic,
  hasCoda,
  swapEnding,
  swapInFinal,
  swapInitial,
  swapNucleus,
  wrongTonesMatching,
} from './ruleHelpers';
import type {
  Mistake,
  MistakeKind,
  MistakenForm,
  Rule,
  RulePart,
  Wrong,
} from './types';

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

// The codas after which the a of English sum is written a, as in sam1
const NASAL_AND_STOPPED_CODAS = ['m', 'n', 'ng', 'p', 't', 'k'];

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

// The pairs that people mix up, and how to tell them apart
const CLOSE_TONES = [
  { pair: ['2', '5'], explanation: '2 升到高（史），5 升到中（市）。' },
  { pair: ['3', '6'], explanation: '3 係中（試），6 係低（事）。' },
  { pair: ['4', '6'], explanation: '4 最低（時），6 高少少（事）。' },
];

const findCloseTones = (from: string, to: string) =>
  CLOSE_TONES.find(({ pair }) => pair.includes(from) && pair.includes(to));

const isCloseToneParts = (right: Parts, to: string) => {
  if (!findCloseTones(right.tone, to)) {
    return false;
  }
  return (
    !isStopped(right.final) ||
    (STOPPED_TONES.has(right.tone) && STOPPED_TONES.has(to))
  );
};

const targetLetterRules: readonly Rule[] = [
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
    kind: 'hearing',
    part: 'initial',
    makeWrong: swapInitial(puffPairs),
    explain: (from, to) => {
      const [without, withPuff] = PUFFS[from] ? [from, to] : [to, from];
      return `${without} 唔噴氣，${withPuff} 噴氣。`;
    },
  },
  {
    kind: 'misread',
    part: 'final',
    makeWrong: (right) => [
      ...swapNucleus('aa', ['a'], hasCoda)(right),
      ...swapNucleus('a', ['aa'], hasCoda)(right),
    ],
    explain: () => 'aa 長（三），a 短（心）。',
  },
  {
    kind: 'hearing',
    part: 'final',
    makeWrong: swapNucleus('a', ['u'], (coda) =>
      NASAL_AND_STOPPED_CODAS.includes(coda),
    ),
    explain: () => '英文 sum 嗰個 u，粵拼寫 a。',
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
    kind: 'hearing',
    part: 'final',
    makeWrong: (right) =>
      right.initial === 'j' ? [] : swapNucleus('yu', ['u'])(right),
    explain: () => 'yu 係一個音，兩個字母都要寫。',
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
    explain: () => 'j 同 yu 都要寫：jyu。',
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
    kind: 'hearing',
    part: 'final',
    makeWrong: swapInFinal(/^ei$/, ['i', 'ai']),
    explain: () => '「飛」嗰個音，寫 ei。',
  },
  {
    kind: 'hearing',
    part: 'final',
    makeWrong: swapInFinal(/^i$/, ['ei']),
    explain: () => '「詩」嗰個音，寫 i。',
  },
  {
    // From Mandarin, which has no -m. It isn't one of Hong Kong's 懶音.
    kind: 'hearing',
    part: 'final',
    makeWrong: swapEnding(...MANDARIN_CODA_PAIR),
    explain: () => '收 m 要合埋嘴（三），收 n 唔使（山）。',
  },
  {
    kind: 'hearing',
    part: 'final',
    makeWrong: ({ final }) => {
      const { nucleus, coda } = splitFinal(final);
      return nucleus && isStopped(coda)
        ? // A short a left alone is often written aa, as in jaa for 一
          (nucleus === 'a' ? ['a', 'aa'] : [nucleus]).map((to) => ({
            parts: { final: to },
            from: `-${coda}`,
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
];

const toneCharacter = (tone: string) =>
  TONES.find((example) => String(example.tone) === tone)?.character;

// Tone rules partition the 5 wrong tones of every syllable:
// stopped-coda violation > close tone pair > any other wrong tone.
const toneRules: readonly Rule[] = [
  stoppedCodaToneRule,
  {
    kind: 'closeTone',
    part: 'tone',
    makeWrong: (right) =>
      wrongTonesMatching(
        right,
        (parts, to) =>
          !isWrongStoppedToneForSyllable(parts, to) &&
          isCloseToneParts(parts, to),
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
          !isWrongStoppedToneForSyllable(parts, to) &&
          !isCloseToneParts(parts, to),
      ),
    explain: (from) => `同「${toneCharacter(from)}」一樣，係第 ${from} 聲。`,
  },
];

const letterRules: readonly Rule[] = [
  ...nonJyutpingLetterRules,
  ...targetLetterRules,
];

const rules: readonly Rule[] = [...letterRules, ...toneRules];

type MadeWrong = { part: RulePart; parts: Partial<Parts>; mistake: Mistake };

const makeWrongs = (right: Parts, selected = rules): MadeWrong[] =>
  selected.flatMap(({ kind, part, makeWrong, explain }) =>
    makeWrong(right).map(({ parts, from, to }) => ({
      part,
      parts,
      mistake: { kind, from, to, explanation: explain(from, to) },
    })),
  );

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
