// The syllable dictionary checked in at public/api/syllables.json: for each
// syllable, its shown character (or null when rare) and every character with
// that accepted reading as one code-point string. To read a loaded one, ask it
// through createSyllableLookup.

import type { AcceptedReadings } from './acceptedReadings';
import type { CharacterSyllable } from './characterSyllable';

type SyllableEntry = {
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

// What a loaded syllable dictionary answers, so that its callers need not know
// its shape, nor guard their own lookups
export type SyllableLookup = {
  // The accepted readings of a character, or none
  getReadings: (character: string) => string[];
  readsSyllable: (character: string, syllable: string) => boolean;
  // The shown character of a syllable, or undefined where it is rare, or not
  // acceptable
  getShownCharacter: (syllable: string) => string | undefined;
  isAcceptable: (syllable: string) => boolean;
  // The characters that read a syllable, in the dictionary's order
  getCharacters: (syllable: string) => string[];
  // Each acceptable syllable once, as the characters in turn first read them.
  // This decides which of two routes as short a ladder takes, and which ladder
  // is picked.
  listAcceptableSyllables: () => string[];
  // Each with its shown character, in the dictionary's order
  listCommonSyllables: () => CharacterSyllable[];
};

export const createSyllableLookup = (
  dictionary: SyllableDictionary,
): SyllableLookup => {
  const { readings } = indexSyllables(dictionary);
  const findEntry = (syllable: string) =>
    Object.hasOwn(dictionary, syllable) ? dictionary[syllable] : undefined;
  const getReadings = (character: string) =>
    Object.hasOwn(readings, character) ? readings[character]! : [];

  return {
    getReadings,
    readsSyllable: (character, syllable) =>
      getReadings(character).includes(syllable),
    getShownCharacter: (syllable) => findEntry(syllable)?.shown ?? undefined,
    isAcceptable: (syllable) => findEntry(syllable) !== undefined,
    getCharacters: (syllable) => [...(findEntry(syllable)?.characters ?? '')],
    listAcceptableSyllables: () => [...new Set(Object.values(readings).flat())],
    listCommonSyllables: () =>
      Object.entries(dictionary).flatMap(([syllable, { shown }]) =>
        shown ? [{ character: shown, syllable }] : [],
      ),
  };
};
