// Shared part-transformation and tone-matching helpers for commonMistakes rules.

import type { Parts } from '../syllableParts';
import type { Wrong } from './types';

const ALL_TONES = ['1', '2', '3', '4', '5', '6'] as const;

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
