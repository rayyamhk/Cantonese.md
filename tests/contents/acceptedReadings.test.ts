// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { readingAdditions } from '@/features/jyutping/lib/acceptedReadings';
import {
  indexSyllables,
  type SyllableDictionary,
} from '@/features/jyutping/lib/syllables';

// The readings that `pnpm update:readings` checked in
describe('the readings that 粵拼Ladder accepts', () => {
  const { readings } = indexSyllables(
    JSON.parse(
      fs.readFileSync(
        path.join(process.cwd(), 'public/api/syllables.json'),
        'utf8',
      ),
    ) as SyllableDictionary,
  );

  it('should give each character one syllable or more', () => {
    expect(
      Object.entries(readings).filter(
        ([character, own]) =>
          [...character].length !== 1 ||
          own.length === 0 ||
          own.some((syllable) => !/^[a-z]+[1-6]$/.test(syllable)),
      ),
    ).toEqual([]);
  });

  // Fails until the script runs again after a change to the additions
  it('should give each addition as a reading', () => {
    for (const { character, reading } of readingAdditions) {
      expect(readings[character]).toContain(reading);
    }
  });

  it('should leave out 懶音, rare changed tones and other rare readings', () => {
    expect(readings).toMatchObject({
      你: ['nei5'],
      我: ['ngo5'],
      愛: ['oi3'],
      日: ['jat6'],
      行: ['haang4', 'hang4', 'hang6', 'hong4'],
    });
  });

  it('should give the common changed tones', () => {
    expect(readings).toMatchObject({
      人: ['jan2', 'jan4'],
      女: ['neoi2', 'neoi5'],
      話: ['waa2', 'waa6'],
    });
  });

  it('should give 聽 its reading in 聽日', () => {
    expect(readings['聽']).toEqual(['teng1', 'ting1', 'ting3']);
  });
});
