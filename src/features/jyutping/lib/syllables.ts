// The syllable dictionary checked in at public/api/syllables.json: for each
// syllable, its shown character (or null when rare) and every character with
// that accepted reading as one code-point string.

import type { AcceptedReadings } from './acceptedReadings';
import type { LadderSyllables } from './ladderMap';

export type SyllableEntry = {
  shown: string | null;
  characters: string;
};

export type SyllableDictionary = Record<string, SyllableEntry>;

// Builds the syllable dictionary from accepted readings and the table of shown
// characters. Keeps the table's syllable order (plus any syllable only in the
// readings, sorted), and each syllable's characters in the order of the
// accepted readings object.
export const buildSyllableDictionary = (
  readings: AcceptedReadings,
  table: LadderSyllables,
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
  for (const [syllable, shown] of Object.entries(table)) {
    const characters = bySyllable.get(syllable);
    if (!characters || characters.length === 0) {
      continue;
    }
    dictionary[syllable] = { shown, characters: characters.join('') };
  }

  const extra = [...bySyllable.keys()]
    .filter((syllable) => !Object.hasOwn(dictionary, syllable))
    .sort();
  for (const syllable of extra) {
    dictionary[syllable] = {
      shown: null,
      characters: bySyllable.get(syllable)!.join(''),
    };
  }

  return dictionary;
};

// Turns a loaded syllable dictionary into the two lookups the games need:
// each character's accepted readings, and each syllable's shown character.
export const indexSyllables = (
  dictionary: SyllableDictionary,
): { readings: AcceptedReadings; shownCharacters: LadderSyllables } => {
  const readings: AcceptedReadings = {};
  const shownCharacters: LadderSyllables = {};

  if (!dictionary || Array.isArray(dictionary)) {
    return { readings, shownCharacters };
  }

  for (const [syllable, entry] of Object.entries(dictionary)) {
    if (!entry || typeof entry.characters !== 'string') {
      continue;
    }
    shownCharacters[syllable] = entry.shown ?? null;
    // Iterate by code point so surrogate-pair characters (e.g. CJK Extension B) stay whole
    for (const character of entry.characters) {
      (readings[character] ??= []).push(syllable);
    }
  }

  return { readings, shownCharacters };
};
