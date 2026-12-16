// Shared part-transformation and tone-matching helpers for commonMistakes rules.

import { type Parts, splitFinal, TONES } from '../syllableParts';
import type { Wrong } from './types';

const ALL_TONES = TONES.map(({ tone }) => String(tone));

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

export const hasCoda = (coda: string) => coda !== '';

// Swaps the nucleus of the final when it is this one and its coda passes,
// keeping the coda, such as the aa of aam
export const swapNucleus =
  (
    nucleus: string,
    wrongs: readonly string[],
    withCoda: (coda: string) => boolean = () => true,
  ) =>
  ({ final }: Parts): Wrong[] => {
    const parts = splitFinal(final);
    return parts.nucleus === nucleus && withCoda(parts.coda)
      ? wrongs.map((to) => ({
          parts: { final: to + parts.coda },
          from: nucleus,
          to,
        }))
      : [];
  };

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
    const { nucleus, coda } = splitFinal(right.final);
    return coda === from
      ? [{ parts: { final: nucleus + to }, from: `-${from}`, to: `-${to}` }]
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
