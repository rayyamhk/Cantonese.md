// Shared types for commonMistakes rules.

import type { Part, Parts } from '../syllableParts';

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

// How a syllable typed differs from the right one: the mistakes in its letters,
// one or one in the initial and one in the final, and the one in its tone
export type SyllableExplanation = {
  letters: Mistake[];
  tone: Mistake | undefined;
};

// A wrong form of a syllable, and the mistake that makes it
export type MistakenForm = { form: string; mistake: Mistake };

// What a mistake makes of a syllable: the parts it changes, and how to name that
export type Wrong = { parts: Partial<Parts>; from: string; to: string };

// A single part of a syllable, or 'letters' when initial and final move together
export type RulePart = Part | 'letters';

export type Rule = {
  kind: MistakeKind;
  part: RulePart;
  makeWrong: (right: Parts) => Wrong[];
  explain: (from: string, to: string) => string;
};
