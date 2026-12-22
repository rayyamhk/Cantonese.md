// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { readingAdditions } from '@/features/jyutping/lib/acceptedReadings';
import { isChartSyllable } from '@/features/jyutping/lib/jyutpingChart';
import {
  createSyllableLookup,
  type SyllableDictionary,
} from '@/features/jyutping/lib/syllables';

// The readings that `pnpm update:readings` checked in
describe('the readings that 粵拼Ladder accepts', () => {
  const dictionary = createSyllableLookup(
    JSON.parse(
      fs.readFileSync(
        path.join(process.cwd(), 'public/api/syllables.json'),
        'utf8',
      ),
    ) as SyllableDictionary,
  );

  const readingsOf = (characters: string) =>
    Object.fromEntries(
      [...characters].map((character) => [
        character,
        dictionary.getReadings(character),
      ]),
    );

  // 粵拼輔助鍵盤 offers only the table's parts, so it can't type these. They
  // use colloquial finals the table leaves out (eu, em, ep, oet, et); a lone a
  // is left out of the syllable dictionary on purpose. A new one fails here, so
  // that someone decides whether the table needs it.
  it('should form every syllable from the parts in 粵拼對照表, except a known few', () => {
    expect(
      dictionary
        .listAcceptableSyllables()
        .filter((syllable) => !isChartSyllable(syllable))
        .sort(),
    ).toEqual([
      ...['coet2', 'et3', 'gep3', 'gep6', 'keu4', 'lem2', 'leu1', 'meu1'],
      ...['oet1', 'pet1', 'pet6', 'wet1', 'zep6', 'zoet2', 'zoet6'],
    ]);
  });

  it('should give each character one syllable or more', () => {
    const characters = new Set(
      dictionary.listAcceptableSyllables().flatMap(dictionary.getCharacters),
    );

    expect(
      [...characters].filter((character) => {
        const own = dictionary.getReadings(character);
        return (
          [...character].length !== 1 ||
          own.length === 0 ||
          own.some((syllable) => !/^[a-z]+[1-6]$/.test(syllable))
        );
      }),
    ).toEqual([]);
  });

  // Fails until the script runs again after a change to the additions
  it('should give each addition as a reading', () => {
    for (const { character, reading } of readingAdditions) {
      expect(dictionary.getReadings(character)).toContain(reading);
    }
  });

  it('should leave out 懶音, rare changed tones and other rare readings', () => {
    expect(readingsOf('你我愛日行')).toEqual({
      你: ['nei5'],
      我: ['ngo5'],
      愛: ['oi3'],
      日: ['jat6'],
      行: ['haang4', 'hang4', 'hang6', 'hong4'],
    });
  });

  it('should give the common changed tones', () => {
    expect(readingsOf('人女話')).toEqual({
      人: ['jan2', 'jan4'],
      女: ['neoi2', 'neoi5'],
      話: ['waa2', 'waa6'],
    });
  });

  it('should give 聽 its reading in 聽日', () => {
    expect(dictionary.getReadings('聽')).toEqual(['teng1', 'ting1', 'ting3']);
  });
});
