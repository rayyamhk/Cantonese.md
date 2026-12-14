import { describe, expect, it } from 'vitest';
import { mapReadings, mapSyllables } from '@/testing/mocks/ladderMap';
import { createLadderMap, getShownCharacter } from './ladderMap';

const map = createLadderMap(mapReadings, mapSyllables);

describe('createLadderMap', () => {
  it("should show each common syllable with the table's character", () => {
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

  it('should leave out a character of the table that does not read its syllable', () => {
    const wrongMap = createLadderMap(mapReadings, {
      ...mapSyllables,
      tin1: '貓',
    });

    expect(wrongMap.characters.has('tin1')).toBe(false);
  });
});

describe('getShownCharacter', () => {
  it('should return the shown character for common syllables and undefined for null, absent, or prototype keys', () => {
    expect(getShownCharacter('maau1', mapSyllables)).toBe('貓');
    expect(getShownCharacter('maau3', mapSyllables)).toBeUndefined();
    expect(getShownCharacter('missing1', mapSyllables)).toBeUndefined();
    expect(getShownCharacter('toString', mapSyllables)).toBeUndefined();
  });
});
