// High-information everyday starter words for 粵拼Wordle, grouped by syllable
// length. Always guaranteed never to match today's target.

import type { LadderSyllables } from './ladderMap';
import { ladderSyllables } from './ladderSyllables';
import type { WordleTarget } from './wordleSchedule';

export const STARTER_CANDIDATES: Record<number, readonly string[]> = {
  3: ['si1', 'go1', 'ce1', 'ji1'],
  4: ['san1', 'hou2', 'zou2', 'tin1'],
  5: ['saan1', 'gaai1', 'daai6', 'caan1'],
  6: ['hoeng1', 'goeng1', 'saang1', 'gwong1'],
};

export const pickStarterWord = (
  targetSyllable: string,
  table: LadderSyllables = ladderSyllables,
): WordleTarget | undefined => {
  const length = targetSyllable.length;
  const curated = STARTER_CANDIDATES[length] ?? [];

  for (const syllable of curated) {
    if (syllable === targetSyllable) {
      continue;
    }
    const character = Object.hasOwn(table, syllable)
      ? table[syllable]
      : undefined;
    if (character) {
      return { character, syllable };
    }
  }

  for (const [syllable, character] of Object.entries(table)) {
    if (
      character &&
      syllable.length === length &&
      syllable !== targetSyllable
    ) {
      return { character, syllable };
    }
  }

  return undefined;
};
