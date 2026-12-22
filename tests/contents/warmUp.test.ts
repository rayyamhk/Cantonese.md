// The readings of the warm-up of 粵拼練習, against the accepted ones

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  createSyllableLookup,
  type SyllableDictionary,
} from '@/features/jyutping/lib/syllables';
import { lessons } from '@/features/jyutpingPractice/lib/warmUp';
import { dataAddresses } from '@/lib/addresses';

const dictionary = createSyllableLookup(
  JSON.parse(
    readFileSync(path.join('public', dataAddresses.syllables), 'utf8'),
  ) as SyllableDictionary,
);

describe('the surnames of the warm-up', () => {
  // With another one, a reader who types it would be right too
  it('should each have the only accepted reading of its character', () => {
    const surnames = Object.values(lessons)
      .flat()
      .flatMap(({ surnames }) => surnames);

    expect(
      surnames.map(({ character }) => [
        character,
        dictionary.getReadings(character),
      ]),
    ).toEqual(
      surnames.map(({ character, syllable }) => [character, [syllable]]),
    );
  });
});
