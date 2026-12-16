// Context-free LSHK Jyutping scheme violations. Each rule is written once, as
// its forward `makeWrong` (how a right syllable goes wrong) and its `explain`
// (the Cantonese sentence). The Jyutping practice runs the rules forward from
// the syllable it knows is right. Jyutdle knows no target, so the rules are run
// once over every syllable the scheme can spell, and `explainTyped` looks up
// what is typed among the wrong spellings they make. When letters could be
// more than one mistake, `EXPLAIN_FIRST` decides which one Jyutdle names.

import {
  INITIALS,
  isStopped,
  joinParts,
  NUCLEI,
  type Parts,
  splitSyllable,
  SYLLABIC_NASALS,
  TONES,
} from '../syllableParts';
import {
  isSyllabic,
  swapEnding,
  swapInFinal,
  swapInitial,
  swapNucleus,
  wrongTonesMatching,
} from './ruleHelpers';
import type { Mistake, Rule } from './types';
import { writeBothLetters, writeSound } from './wordings';

const isInitial = (letters: string) =>
  (INITIALS as readonly string[]).includes(letters);

const notInJyutping = (from: string, to: string) =>
  `粵拼冇 ${to}，寫 ${from}。`;

// Initials spelt with letters outside Jyutping.
const NON_JYUTPING_INITIALS: Record<string, readonly string[]> = {
  z: ['zh', 'ts', 'ch', 'tz', 'dz', 'tsz'],
  c: ['ch', 'ts', 'q', 'tsz'],
  s: ['sh', 'x'],
};

const GW_KW_U_INITIALS: Record<string, readonly string[]> = {
  gw: ['gu', 'ku', 'qu'],
  kw: ['ku', 'gu', 'qu'],
};
const GW_KW_BEFORE_U_INITIALS: Record<string, readonly string[]> = {
  g: ['gw', 'kw'],
  k: ['kw'],
};
const GW_KW_BEFORE_U_FINALS = new Set(['u', 'ui', 'un', 'ut']);

const BARE_AA_WRONGS: readonly string[] = ['a', 'ah', 'ar'];
const EO_BEFORE_INT_WRONGS: readonly string[] = ['oe', 'eu'];
const OE_WRONGS: readonly string[] = ['eo', 'eu'];
const YU_WRONGS: readonly string[] = ['ue', 'y', 'yue'];
const JYU_WRONGS: readonly string[] = ['yu', 'jy', 'y', 'yue'];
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

const SYLLABIC_M_WRONGS: readonly string[] = ['mm', 'hm'];

const STOPPED_CODA_WRONGS: ReadonlyArray<readonly [string, string]> = [
  ['p', 'b'],
  ['t', 'd'],
  ['k', 'g'],
];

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

const yInitialRule: Rule = {
  kind: 'nonJyutping',
  part: 'initial',
  // The j of jyu goes with its yu, below
  makeWrong: (right) =>
    right.final.startsWith('yu') ? [] : swapInitial({ j: ['y'] })(right),
  explain: () => '英文 y 嗰個音，粵拼寫 j。',
};

const gwKwUInitialRule: Rule = {
  kind: 'nonJyutping',
  part: 'initial',
  // Skip gu/ku before bare i, where gu+i would spell the legal syllable gui.
  // No syllable has gw or kw before u or yu, so there gu or ku could as well
  // be g or k, then u or yu.
  makeWrong: (right) => {
    if (/^y?u/.test(right.final)) {
      return [];
    }
    return right.final === 'i'
      ? swapInitial({ gw: ['qu'], kw: ['qu'] })(right)
      : swapInitial(GW_KW_U_INITIALS)(right);
  },
  explain: (from) => `${from} 係一個聲母，寫 w，唔寫 u。`,
};

const nonJyutpingInitialRule: Rule = {
  kind: 'nonJyutping',
  part: 'initial',
  makeWrong: swapInitial(NON_JYUTPING_INITIALS),
  explain: notInJyutping,
};

const gwKwBeforeURule: Rule = {
  kind: 'nonJyutping',
  part: 'initial',
  makeWrong: (right) =>
    GW_KW_BEFORE_U_FINALS.has(right.final)
      ? swapInitial(GW_KW_BEFORE_U_INITIALS)(right)
      : [],
  explain: () => '後面係 u，唔使加 w。',
};

const bareAaRule: Rule = {
  kind: 'nonJyutping',
  part: 'final',
  makeWrong: swapInFinal(/^aa$/, BARE_AA_WRONGS),
  explain: () => '後面冇韻尾，一定寫 aa。',
};

const eoBeforeIntRule: Rule = {
  kind: 'nonJyutping',
  part: 'final',
  makeWrong: swapNucleus('eo', EO_BEFORE_INT_WRONGS, (coda) =>
    ['i', 'n', 't'].includes(coda),
  ),
  explain: (_, to) => `i、n、t 前面寫 eo，唔寫 ${to}。`,
};

const oeBeforeNgKRule: Rule = {
  kind: 'nonJyutping',
  part: 'final',
  makeWrong: swapNucleus('oe', OE_WRONGS, (coda) => ['ng', 'k'].includes(coda)),
  explain: () => 'ng、k 前面寫 oe。',
};

const bareOeRule: Rule = {
  kind: 'nonJyutping',
  part: 'final',
  makeWrong: swapInFinal(/^oe$/, OE_WRONGS),
  explain: () => '後面冇韻尾，寫 oe。',
};

const jyuRule: Rule = {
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
  explain: () => writeBothLetters.jyu,
};

const yuRule: Rule = {
  kind: 'nonJyutping',
  part: 'final',
  makeWrong: (right) =>
    right.initial === 'j' ? [] : swapNucleus('yu', YU_WRONGS)(right),
  explain: () => writeBothLetters.yu,
};

const eiAsIeRule: Rule = {
  kind: 'nonJyutping',
  part: 'final',
  makeWrong: swapInFinal(/^ei$/, ['ie']),
  explain: () => writeSound('ei'),
};

const iAsIeRule: Rule = {
  kind: 'nonJyutping',
  part: 'final',
  // Hong Kong romanization sze/sz applies to s + i (such as 詩), not other initials
  makeWrong: (right) =>
    swapInFinal(
      /^i$/,
      right.initial === 's' ? ['ie', ...S_I_WRONGS] : ['ie'],
    )(right),
  explain: () => writeSound('i'),
};

const nonJyutpingFinalRule: Rule = {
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
};

const aiAsYRule: Rule = {
  kind: 'nonJyutping',
  part: 'final',
  makeWrong: swapInFinal(/^ai$/, ['y']),
  explain: () => writeSound('ai'),
};

const stoppedCodaRule: Rule = {
  kind: 'nonJyutping',
  part: 'final',
  makeWrong: (right) =>
    STOPPED_CODA_WRONGS.flatMap(([from, to]) => swapEnding(from, to)(right)),
  explain: () => '粵拼收 p、t、k，唔寫 b、d、g。',
};

export const nonJyutpingLetterRules: readonly Rule[] = [
  yInitialRule,
  gwKwUInitialRule,
  nonJyutpingInitialRule,
  gwKwBeforeURule,
  bareAaRule,
  eoBeforeIntRule,
  oeBeforeNgKRule,
  bareOeRule,
  jyuRule,
  yuRule,
  eiAsIeRule,
  iAsIeRule,
  nonJyutpingFinalRule,
  aiAsYRule,
  stoppedCodaRule,
];

export const stoppedCodaToneRule: Rule = {
  kind: 'nonJyutping',
  part: 'tone',
  makeWrong: (right) =>
    wrongTonesMatching(right, isWrongStoppedToneForSyllable),
  explain: () => '收 p、t、k，通常係 1、3、6 聲。',
};

// Those who learnt nine tones write 1, 3 and 6 of a syllable that ends in -p,
// -t or -k as 7, 8 and 9
const NINE_TONES: Record<string, { tone: string; name: string }> = {
  '1': { tone: '7', name: '陰入' },
  '3': { tone: '8', name: '中入' },
  '6': { tone: '9', name: '陽入' },
};

export const nineTonesRule: Rule = {
  kind: 'nonJyutping',
  part: 'tone',
  makeWrong: (right) => {
    const nine = isStopped(right.final) ? NINE_TONES[right.tone] : undefined;
    return nine
      ? [{ parts: { tone: nine.tone }, from: right.tone, to: nine.tone }]
      : [];
  },
  explain: (from, to) =>
    `粵拼只有 1–6 聲，第 ${to} 聲（${NINE_TONES[from]!.name}）寫做 ${from}。`,
};

// A q pressed on its own could start pinyin's q, which 粵拼 writes c, or the
// qu of English, as in queen, which it writes kw. So it names c and k, before
// the next letter tells which, as only a key can be.
const qKeyRule: Rule = {
  kind: 'nonJyutping',
  part: 'initial',
  makeWrong: () => [],
  explain: (from, to) => `粵拼冇 ${to}，試下用 ${from}。`,
};

// Without the right syllable, ie could be the ei of 飛 or the i of 詩, whose
// rules each word it for their own sound. So Jyutdle names both, as one rule.
const ieRule: Rule = {
  kind: 'nonJyutping',
  part: 'final',
  makeWrong: () => [],
  explain: notInJyutping,
};

// When letters could be more than one mistake, Jyutdle names the one whose
// rule comes first here, as it can't know which syllable was meant. A spelling
// outside Jyutping, such as the ch of cha or the gu of guaa, comes before
// anything else wrong with the letters.
const EXPLAIN_FIRST: readonly Rule[] = [
  // yu, yun, yuen: the jyu of 魚 run together, before a j written y
  jyuRule,
  yInitialRule,
  // quo, que: gw or kw written with a u, before a c written q
  gwKwUInitialRule,
  nonJyutpingInitialRule,
  // by, my: the ai of 米 written y, before yu written y. ORDER_AFTER turns
  // these two around after z, c and s.
  aiAsYRule,
  // suen: the yun of 孫 syun, before the eon of 信 seon written uen
  yuRule,
  bareAaRule,
  eoBeforeIntRule,
  oeBeforeNgKRule,
  bareOeRule,
  iAsIeRule,
  ieRule,
  nonJyutpingFinalRule,
  stoppedCodaRule,
  // kwoo: the oo of ku is named before the w
  gwKwBeforeURule,
];

// Where `EXPLAIN_FIRST` turns around after some initials
const ORDER_AFTER: readonly {
  initials: readonly string[];
  first: Rule;
  then: Rule;
}[] = [
  // zy, cy, sy: the yu of 豬 zyu, 處 cyu and 書 syu, before ai written y
  { initials: ['z', 'c', 's'], first: yuRule, then: aiAsYRule },
];

// A mistake that typed letters could be, made from a syllable with this initial
type Candidate = { rule: Rule; initial: string; from: string; to: string };

// Every initial, or none, before every final, and the syllabic m and ng
const GRID: readonly Parts[] = [
  ...INITIALS.flatMap((initial) =>
    NUCLEI.flatMap(({ nucleus, codas }) =>
      codas.map((coda) => ({ initial, final: nucleus + coda, tone: '' })),
    ),
  ),
  ...SYLLABIC_NASALS.map((final) => ({ initial: '', final, tone: '' })),
];

// What the rules make of a syllable, each as a candidate for its letters. Both
// rules that write ie name it as the one ie rule.
const madeWrong = (right: Parts) =>
  nonJyutpingLetterRules.flatMap((rule) =>
    rule.makeWrong(right).map(({ parts, from, to }) => ({
      parts,
      part: rule.part,
      candidate: {
        rule:
          (rule === eiAsIeRule || rule === iAsIeRule) && to === 'ie'
            ? ieRule
            : rule,
        initial: right.initial,
        from,
        to,
      },
    })),
  );

// Every syllable the scheme can spell, without a tone, but for what a rule says
// is written another way, such as yu with no initial (jyu) or gwu (gu)
const SPELLABLE: readonly Parts[] = (() => {
  const wrong = new Set(
    GRID.flatMap((right) =>
      madeWrong(right).map(({ parts }) => joinParts({ ...right, ...parts })),
    ),
  );
  return GRID.filter((right) => !wrong.has(joinParts(right)));
})();

const spellable: ReadonlySet<string> = new Set(SPELLABLE.map(joinParts));

const spellableStarts = new Set(
  [...spellable].flatMap((each) =>
    [...each].map((_, end) => each.slice(0, end + 1)),
  ),
);

// What each wrong spelling of a spellable syllable could be: one mistake, or one
// in the initial and one in the final, as `explainSyllable` reads them
const candidatesByLetters = new Map<string, Candidate[]>();

// Each initial spelt outside Jyutping, such as ch or gu, with the mistakes it
// could be and the first letter of each final it comes before
const wrongInitials = new Map<
  string,
  { candidates: Candidate[]; before: Set<string> }
>();

for (const right of SPELLABLE) {
  const made = madeWrong(right);
  const inInitial = made.filter(({ part }) => part === 'initial');
  const inFinal = made.filter(({ part }) => part === 'final');
  const forms = [
    ...made.map(({ parts, candidate }) => ({ parts, candidates: [candidate] })),
    ...inInitial.flatMap((first) =>
      inFinal.map((second) => ({
        parts: { ...first.parts, ...second.parts },
        candidates: [first.candidate, second.candidate],
      })),
    ),
  ];
  for (const { parts, candidates } of forms) {
    const wrong = joinParts({ ...right, ...parts });
    if (!spellable.has(wrong)) {
      candidatesByLetters.set(wrong, [
        ...(candidatesByLetters.get(wrong) ?? []),
        ...candidates,
      ]);
    }
  }
  for (const { parts, candidate } of inInitial) {
    const { initial } = parts;
    if (initial !== undefined && !isInitial(initial)) {
      const entry = wrongInitials.get(initial) ?? {
        candidates: [],
        before: new Set(),
      };
      entry.candidates.push(candidate);
      entry.before.add(right.final.charAt(0));
      wrongInitials.set(initial, entry);
    }
  }
}

for (const { rule } of [...candidatesByLetters.values()].flat()) {
  if (!EXPLAIN_FIRST.includes(rule)) {
    throw new Error(`Put each non-Jyutping rule in EXPLAIN_FIRST`);
  }
}

const wrongInitialsLongestFirst = [...wrongInitials.keys()].toSorted(
  (a, b) => b.length - a.length,
);

// The rules that spell an initial outside Jyutping, which can be told before
// the rest of the letters are typed
const prefixRules = new Set(
  [...wrongInitials.values()].flatMap(({ candidates }) =>
    candidates.map(({ rule }) => rule),
  ),
);

// The vowels. The y of yu is not one on its own.
const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);

// For letters no rule makes whole, which start with an initial spelt outside
// Jyutping: the longest one that comes before a final starting like the rest,
// or that starts no syllable and comes before a vowel, such as the qu of quu.
// Else the longest that starts no syllable, such as the ch of chzz.
const prefixCandidates = (letters: string): Candidate[] | undefined => {
  const starting = wrongInitialsLongestFirst.filter((initial) =>
    letters.startsWith(initial),
  );
  const initial =
    starting.find((each) => {
      const next = letters.charAt(each.length);
      return (
        wrongInitials.get(each)!.before.has(next) ||
        (!spellableStarts.has(each) && VOWELS.has(next))
      );
    }) ?? starting.find((each) => !spellableStarts.has(each));
  return initial === undefined
    ? undefined
    : wrongInitials.get(initial)!.candidates;
};

// No syllable ends in b, d or g, whatever its final, so this names them also
// after a final outside 粵拼對照表, such as the ep of 夾 gep6
const voicedEndingCandidates = (letters: string): Candidate[] | undefined => {
  const { initial, final } = splitSyllable(`${letters}1`);
  const ending = /^[aeiouy]+([bdg])$/.exec(final)?.[1];
  const coda = STOPPED_CODA_WRONGS.find(([, to]) => to === ending)?.[0];
  return coda
    ? [{ rule: stoppedCodaRule, initial, from: `-${coda}`, to: `-${ending}` }]
    : undefined;
};

const comesFirst = (a: Candidate, b: Candidate): number => {
  const turned = ORDER_AFTER.find(
    ({ initials, first, then }) =>
      a.initial === b.initial &&
      initials.includes(a.initial) &&
      [first, then].includes(a.rule) &&
      [first, then].includes(b.rule) &&
      a.rule !== b.rule,
  );
  if (turned) {
    return a.rule === turned.first ? -1 : 1;
  }
  return EXPLAIN_FIRST.indexOf(a.rule) - EXPLAIN_FIRST.indexOf(b.rule);
};

type Explained = { rule: Rule; mistake: Mistake };

// The mistake that comes first, naming each right part it could be with 或者,
// such as c 或者 z for ch
const explainFirst = (candidates: readonly Candidate[]): Explained => {
  const [first] = candidates.toSorted(comesFirst);
  const { rule, to } = first!;
  const from = [
    ...new Set(
      candidates
        .filter((each) => each.rule === rule && each.to === to)
        .map((each) => each.from),
    ),
  ]
    .sort()
    .join(' 或者 ');
  return {
    rule,
    mistake: { kind: rule.kind, from, to, explanation: rule.explain(from, to) },
  };
};

// The mistake Jyutdle names for letters, if they are spelt outside Jyutping
const explainSpelling = (letters: string): Explained | undefined => {
  if (spellable.has(letters)) {
    return undefined;
  }
  const candidates =
    candidatesByLetters.get(letters) ??
    prefixCandidates(letters) ??
    voicedEndingCandidates(letters);
  return candidates ? explainFirst(candidates) : undefined;
};

// What a key pressed on its own could be: a tone that 粵拼 doesn't have, made
// from every stopped syllable, or a lone q
const keyCandidates = new Map<string, Candidate[]>([
  [
    'q',
    ['c', 'k'].map((from) => ({ rule: qKeyRule, initial: '', from, to: 'q' })),
  ],
]);
for (const right of GRID) {
  for (const { tone } of TONES) {
    for (const { from, to } of nineTonesRule.makeWrong({
      ...right,
      tone: String(tone),
    })) {
      keyCandidates.set(to, [
        ...(keyCandidates.get(to) ?? []),
        { rule: nineTonesRule, initial: right.initial, from, to },
      ]);
    }
  }
}

// A tone that letters ending in -p, -t or -k don't take, when they take 1, 3
// or 6, naming those they take
const explainStoppedTone = (
  letters: string,
  tone: string,
  tones: readonly string[],
): Mistake | undefined => {
  if (!isWrongStoppedCodaTone(letters, tone, tones)) {
    return undefined;
  }
  const from = tones
    .filter((each) => STOPPED_TONES.has(each))
    .sort()
    .join(' 或者 ');
  const { kind, explain } = stoppedCodaToneRule;
  return { kind, from, to: tone, explanation: explain(from, tone) };
};

// What was typed, without the syllable that was meant
export type Typed =
  // All the letters of a syllable, without its tone
  | { letters: string }
  // The first letters of a syllable, which may not be all of them
  | { start: string }
  // A key pressed on its own, a letter or a tone
  | { key: string }
  // The letters of a syllable, which take these tones, and another tone
  | { letters: string; tone: string; tones: readonly string[] };

// Why what was typed is not 粵拼, without knowing the syllable that was meant.
// The letters are spelt outside 粵拼; the start has an initial spelt outside
// it, which can be told before the rest is typed; a key is one that no
// syllable has, such as q, x or 7; and a tone is one that letters ending in -p,
// -t or -k don't take. Letters that 粵拼 could spell get none, even when no
// syllable is spelt with them, so finding none doesn't make them right.
export const explainTyped = (typed: Typed): Mistake | undefined => {
  if ('key' in typed) {
    const { key } = typed;
    const candidates =
      keyCandidates.get(key) ?? wrongInitials.get(key)?.candidates;
    return candidates && explainFirst(candidates).mistake;
  }
  if ('start' in typed) {
    const explained = explainSpelling(typed.start.toLowerCase());
    return explained && prefixRules.has(explained.rule)
      ? explained.mistake
      : undefined;
  }
  if ('tone' in typed) {
    return explainStoppedTone(typed.letters, typed.tone, typed.tones);
  }
  const letters = typed.letters.toLowerCase();
  return /^[a-z]+$/.test(letters)
    ? explainSpelling(letters)?.mistake
    : undefined;
};
