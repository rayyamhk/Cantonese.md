// What a Jyutping syllable is made of: its initial, its final and its tone, and
// which one of them differs between two syllables. It holds the one inventory
// of the parts of a chart syllable: the initials, the finals split into a
// nucleus and a coda, the syllabic m and ng, and the tones. 粵拼對照表 picks
// its everyday examples from it, and the assist keyboard, the common mistakes,
// Jyutdle and the warm-up read their parts from it. Whether a syllable is
// acceptable is for the syllable dictionary, not for this module.

export type Part = 'initial' | 'final' | 'tone';

export const PARTS: Part[] = ['initial', 'final', 'tone'];

// No initial is the empty string, as in 愛 oi3
export type Parts = Record<Part, string>;

// The initials in LSHK's order: the lips, the tongue tip, the back of the
// tongue, rounded, and the hissing sounds. No initial fills the gap before the
// hissing sounds, as it does in 粵拼對照表.
export const INITIALS = [
  'b',
  'p',
  'm',
  'f',
  'd',
  't',
  'n',
  'l',
  'g',
  'k',
  'ng',
  'h',
  'gw',
  'kw',
  'w',
  '',
  'z',
  'c',
  's',
  'j',
] as const;

export type Initial = (typeof INITIALS)[number];

// A final is a nucleus, then a coda or none, as aa and ng in aang
type FinalParts = { nucleus: string; coda: string };

// Each vowel nucleus with the codas it takes, in the order none, -i, -u, -m,
// -n, -ng, -p, -t, -k. No coda is the empty string, as in 家 gaa1.
// The colloquial finals eu, em, ep and oet are not here, as 粵拼對照表 leaves
// them out, though some acceptable syllables have them, such as 喵 meu1.
export const NUCLEI: readonly { nucleus: string; codas: readonly string[] }[] =
  [
    { nucleus: 'aa', codas: ['', 'i', 'u', 'm', 'n', 'ng', 'p', 't', 'k'] },
    { nucleus: 'a', codas: ['i', 'u', 'm', 'n', 'ng', 'p', 't', 'k'] },
    { nucleus: 'e', codas: ['', 'i', 'ng', 'k'] },
    { nucleus: 'i', codas: ['', 'u', 'm', 'n', 'ng', 'p', 't', 'k'] },
    { nucleus: 'o', codas: ['', 'i', 'u', 'n', 'ng', 't', 'k'] },
    { nucleus: 'u', codas: ['', 'i', 'n', 'ng', 't', 'k'] },
    { nucleus: 'oe', codas: ['', 'ng', 'k'] },
    { nucleus: 'eo', codas: ['i', 'n', 't'] },
    { nucleus: 'yu', codas: ['', 'n', 't'] },
  ];

// A syllabic m or ng, as in 唔 m4 and 五 ng5, is a final of its own: its
// nucleus, with no coda
export const SYLLABIC_NASALS: readonly string[] = ['m', 'ng'];

// The codas that stop a syllable short, as in 七 cat1
const STOPPED_CODAS = ['p', 't', 'k'];

// Whether a final, or the letters of a syllable, end in -p, -t or -k
export const isStopped = (letters: string) =>
  STOPPED_CODAS.some((coda) => letters.endsWith(coda));

// 陰調 1–3 and 陽調 4–6
export type ToneGroup = 'yin' | 'yang';

// A tone, with a character that everyone knows. All six read si. Its name is
// its group and 平, 上 or 去, as 陰平 for tone 1. Its pitch is where it starts
// and ends from 1 (low) to 5 (high), in the common modern Hong Kong values,
// or one level for a 入聲, which is too short to move;
// some sources give 25 for tone 2 and 13 for tone 5.
export type ToneExample = {
  tone: number;
  character: string;
  syllable: string;
  group: ToneGroup;
  name: string;
  pitch: string;
};

export const TONES: readonly ToneExample[] = [
  {
    tone: 1,
    character: '詩',
    syllable: 'si1',
    group: 'yin',
    name: '陰平',
    pitch: '55',
  },
  {
    tone: 2,
    character: '史',
    syllable: 'si2',
    group: 'yin',
    name: '陰上',
    pitch: '35',
  },
  {
    tone: 3,
    character: '試',
    syllable: 'si3',
    group: 'yin',
    name: '陰去',
    pitch: '33',
  },
  {
    tone: 4,
    character: '時',
    syllable: 'si4',
    group: 'yang',
    name: '陽平',
    pitch: '21',
  },
  {
    tone: 5,
    character: '市',
    syllable: 'si5',
    group: 'yang',
    name: '陽上',
    pitch: '23',
  },
  {
    tone: 6,
    character: '事',
    syllable: 'si6',
    group: 'yang',
    name: '陽去',
    pitch: '22',
  },
];

// The 入聲, which end in -p, -t or -k: written with tones 1, 3 and 6 and
// sharing their pitch, only cut short
export const ENTERING_TONES: readonly ToneExample[] = [
  {
    tone: 1,
    character: '色',
    syllable: 'sik1',
    group: 'yin',
    name: '陰入',
    pitch: '5',
  },
  {
    tone: 3,
    character: '錫',
    syllable: 'sek3',
    group: 'yin',
    name: '中入',
    pitch: '3',
  },
  {
    tone: 6,
    character: '食',
    syllable: 'sik6',
    group: 'yang',
    name: '陽入',
    pitch: '2',
  },
];

const longestFirst = (pieces: readonly string[]) =>
  pieces
    .filter((piece) => piece.length > 0)
    .toSorted((a, b) => b.length - a.length);

// The two-letter initials first, so that gw is not g
export const INITIALS_LONGEST_FIRST = longestFirst(INITIALS);

// The two-letter nuclei first, so that aa is not a
export const NUCLEI_LONGEST_FIRST = longestFirst(
  NUCLEI.map(({ nucleus }) => nucleus),
);

// A syllable well formed as accepted readings are, such as maau1
export const splitSyllable = (syllable: string): Parts => {
  const tone = syllable.slice(-1);
  const letters = syllable.slice(0, -1);
  // A syllabic m or ng is a final with no initial
  if (SYLLABIC_NASALS.includes(letters)) {
    return { initial: '', final: letters, tone };
  }
  const initial =
    INITIALS_LONGEST_FIRST.find(
      (initial) => letters.startsWith(initial) && letters !== initial,
    ) ?? '';
  return { initial, final: letters.slice(initial.length), tone };
};

// The nucleus and coda of a final, such as aa and ng in aang. A syllabic m or
// ng is a nucleus with no coda.
export const splitFinal = (final: string): FinalParts => {
  if (SYLLABIC_NASALS.includes(final)) {
    return { nucleus: final, coda: '' };
  }
  const nucleus =
    NUCLEI_LONGEST_FIRST.find((nucleus) => final.startsWith(nucleus)) ?? '';
  return { nucleus, coda: final.slice(nucleus.length) };
};

export const joinParts = ({ initial, final, tone }: Parts) =>
  initial + final + tone;

// The one part that differs between two syllables
export type Change = { part: Part; from: string; to: string };

// What changes from one syllable to another, when exactly one part does
export const findChange = (from: string, to: string): Change | undefined => {
  const before = splitSyllable(from);
  const after = splitSyllable(to);
  const changed = PARTS.filter((part) => before[part] !== after[part]);
  const [part] = changed;
  return changed.length === 1 && part
    ? { part, from: before[part], to: after[part] }
    : undefined;
};
