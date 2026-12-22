import { describe, expect, it } from 'vitest';
import { mapReadings, mapSyllables } from '@/testing/mocks/ladderMap';
import { createTestLookup } from '@/testing/mocks/syllableLookup';
import { createLadderMap } from './ladderMap';

const map = createLadderMap(createTestLookup(mapReadings, mapSyllables));

describe('createLadderMap', () => {
  it('should show each common syllable with its shown character', () => {
    expect(map.characters).toEqual(
      new Map([
        ['maau1', '貓'],
        ['gaau1', '交'],
        ['gaau2', '搞'],
        ['gau2', '狗'],
        ['tin1', '天'],
      ]),
    );
  });

  it('should link every syllable the readings reach, rare ones too', () => {
    expect(map.neighbours.get('maau1')).toEqual(['gaau1', 'maau2', 'maau3']);
    expect(map.neighbours.get('maau3')).toEqual(['maau1', 'maau2']);
  });

  it('should leave out a shown character that does not read its syllable', () => {
    const wrongMap = createLadderMap(
      createTestLookup(mapReadings, { ...mapSyllables, tin1: '貓' }),
    );

    expect(wrongMap.characters.has('tin1')).toBe(false);
  });
});
