// Shared types and part-transformation helpers for commonMistakes rules.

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

// Each tone with a character that everyone knows, all read si
export const TONE_EXAMPLES: Readonly<Record<string, string>> = {
  1: '詩',
  2: '史',
  3: '試',
  4: '時',
  5: '市',
  6: '事',
};

export const ALL_TONES = Object.keys(TONE_EXAMPLES);

export const isSyllabic = ({ initial, final }: Parts) =>
  initial === '' && (final === 'm' || final === 'ng');

export const swapInitial =
  (wrongs: Record<string, readonly string[]>) =>
  ({ initial }: Parts): Wrong[] =>
    (wrongs[initial] ?? []).map((to) => ({
      parts: { initial: to },
      from: initial,
      to,
    }));

// Swaps the letters of the final that match. The same letters may come in many
// finals, such as the a of both am and at.
export const swapInFinal =
  (letters: RegExp, wrongs: readonly string[]) =>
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

export const swapEnding =
  (from: string, to: string) =>
  (right: Parts): Wrong[] => {
    const [, vowel, ending] = /^([aeiouy]+)(.+)$/.exec(right.final) ?? [];
    return ending === from
      ? [{ parts: { final: vowel + to }, from: `-${from}`, to: `-${to}` }]
      : [];
  };

export const wrongTonesMatching = (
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
