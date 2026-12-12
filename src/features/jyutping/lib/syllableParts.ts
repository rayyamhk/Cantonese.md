// What a Jyutping syllable is made of: its initial, its final and its tone, and
// which one of them differs between two syllables.

export type Part = 'initial' | 'final' | 'tone';

export const PARTS: Part[] = ['initial', 'final', 'tone'];

// No initial is the empty string, as in 愛 oi3
export type Parts = Record<Part, string>;

// The initials of LSHK's scheme, the two-letter ones first, so that gw is not g
const INITIALS = [
  ...['ng', 'gw', 'kw'],
  ...['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'w', 'z', 'c'],
  ...['s', 'j'],
];

// A syllable well formed as accepted readings are, such as maau1
export const splitSyllable = (syllable: string): Parts => {
  const tone = syllable.slice(-1);
  const letters = syllable.slice(0, -1);
  // A syllabic m or ng, as in 唔 m4 and 吳 ng4, is a final with no initial
  if (letters === 'm' || letters === 'ng') {
    return { initial: '', final: letters, tone };
  }
  const initial =
    INITIALS.find(
      (initial) => letters.startsWith(initial) && letters !== initial,
    ) ?? '';
  return { initial, final: letters.slice(initial.length), tone };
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
