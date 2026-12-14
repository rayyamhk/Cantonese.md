// The syllable dictionary checked in at public/api/syllables.json: for each
// syllable, its shown character (or null when rare) and every character with
// that accepted reading as one code-point string.

import type { AcceptedReadings } from './acceptedReadings';

export type SyllableEntry = {
  shown: string | null;
  characters: string;
};

export type SyllableDictionary = Record<string, SyllableEntry>;

// Each syllable with its shown character, or null for a rare syllable
export type ShownCharacters = Record<string, string | null>;

// The character shown for a syllable, or undefined when rare (null) or absent
export const getShownCharacter = (
  syllable: string,
  shownCharacters: ShownCharacters,
): string | undefined =>
  Object.hasOwn(shownCharacters, syllable)
    ? (shownCharacters[syllable] ?? undefined)
    : undefined;

// Builds the syllable dictionary in sorted syllable order from accepted
// readings and each syllable's shown character (or null for a new/rare
// syllable). Keeps each syllable's characters in the order of the accepted
// readings object, and omits syllables that no character reads.
export const buildSyllableDictionary = (
  readings: AcceptedReadings,
  shownCharacters: ShownCharacters,
): SyllableDictionary => {
  const bySyllable = new Map<string, string[]>();
  for (const [character, own] of Object.entries(readings)) {
    for (const syllable of own) {
      let list = bySyllable.get(syllable);
      if (!list) {
        list = [];
        bySyllable.set(syllable, list);
      }
      list.push(character);
    }
  }

  const dictionary: SyllableDictionary = {};
  for (const syllable of [...bySyllable.keys()].sort()) {
    const shown = Object.hasOwn(shownCharacters, syllable)
      ? (shownCharacters[syllable] ?? null)
      : null;
    dictionary[syllable] = {
      shown,
      characters: bySyllable.get(syllable)!.join(''),
    };
  }

  return dictionary;
};

// Turns a loaded syllable dictionary into the two lookups the games need:
// each character's accepted readings, and each syllable's shown character.
export const indexSyllables = (
  dictionary: SyllableDictionary,
): { readings: AcceptedReadings; shownCharacters: ShownCharacters } => {
  const readings: AcceptedReadings = {};
  const shownCharacters: ShownCharacters = {};

  for (const [syllable, { shown, characters }] of Object.entries(dictionary)) {
    shownCharacters[syllable] = shown;
    // Iterate by code point so surrogate-pair characters (e.g. CJK Extension B) stay whole
    for (const character of characters) {
      (readings[character] ??= []).push(syllable);
    }
  }

  return { readings, shownCharacters };
};
