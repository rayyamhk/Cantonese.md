import { describe, expect, it } from 'vitest';
import { mapSyllables } from '@/testing/mocks/ladderMap';
import {
  buildSyllableDictionary,
  createSyllableLookup,
  getShownCharacter,
  indexSyllables,
} from './syllables';

describe('buildSyllableDictionary and indexSyllables', () => {
  it('should build entries in syllable order and keep each syllable’s characters in readings order', () => {
    const readings = {
      人: ['jan4', 'jan2'],
      仁: ['jan4'],
      𡁻: ['ziu6'],
    };
    const shownCharacters = {
      jan2: null,
      jan4: '人',
      ziu6: '𡁻',
    };

    const dictionary = buildSyllableDictionary(readings, shownCharacters);
    expect(Object.keys(dictionary)).toEqual(['jan2', 'jan4', 'ziu6']);
    expect(dictionary).toEqual({
      jan2: { shown: null, characters: '人' },
      jan4: { shown: '人', characters: '人仁' },
      ziu6: { shown: '𡁻', characters: '𡁻' },
    });
  });

  it('should split characters by code point (preserving surrogate pairs) and rebuild both lookups', () => {
    const dictionary = {
      aak2: { shown: null, characters: '𠱁' },
      jan4: { shown: '人', characters: '人仁𠱁' },
    };

    const { readings, shownCharacters } = indexSyllables(dictionary);
    expect(shownCharacters).toEqual({
      aak2: null,
      jan4: '人',
    });
    expect(readings).toEqual({
      '𠱁': ['aak2', 'jan4'],
      人: ['jan4'],
      仁: ['jan4'],
    });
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

describe('createSyllableLookup', () => {
  // 𠱁, a surrogate pair, is the first character and reads the first syllable
  // and the last
  const lookup = createSyllableLookup({
    aak2: { shown: null, characters: '𠱁' },
    jan2: { shown: '忍', characters: '忍人' },
    jan4: { shown: '人', characters: '人仁𠱁' },
  });

  it('should give the accepted readings of a character', () => {
    expect(lookup.getReadings('人')).toEqual(['jan2', 'jan4']);
    expect(lookup.getReadings('𠱁')).toEqual(['aak2', 'jan4']);
  });

  it('should say whether a character reads a syllable', () => {
    expect(lookup.readsSyllable('人', 'jan4')).toBe(true);
    expect(lookup.readsSyllable('仁', 'jan2')).toBe(false);
    expect(lookup.readsSyllable('貓', 'jan4')).toBe(false);
  });

  it('should give the shown character of a syllable, and none where it is rare or not acceptable', () => {
    expect(lookup.getShownCharacter('jan4')).toBe('人');
    expect(lookup.getShownCharacter('aak2')).toBeUndefined();
    expect(lookup.getShownCharacter('maau1')).toBeUndefined();
  });

  it('should say whether a syllable is acceptable, common or rare', () => {
    expect(lookup.isAcceptable('jan4')).toBe(true);
    expect(lookup.isAcceptable('aak2')).toBe(true);
    expect(lookup.isAcceptable('maau1')).toBe(false);
  });

  it('should give the characters that read a syllable, in the file’s order', () => {
    expect(lookup.getCharacters('jan4')).toEqual(['人', '仁', '𠱁']);
    expect(lookup.getCharacters('maau1')).toEqual([]);
  });

  it('should list every acceptable syllable once, as the characters in turn first read them', () => {
    expect(lookup.listAcceptableSyllables()).toEqual(['aak2', 'jan4', 'jan2']);
  });

  it('should list the common syllables with their shown characters, in the file’s order', () => {
    expect(lookup.listCommonSyllables()).toEqual([
      { character: '忍', syllable: 'jan2' },
      { character: '人', syllable: 'jan4' },
    ]);
  });

  it('should answer for no character or syllable that only an object has', () => {
    for (const key of ['toString', 'constructor', '__proto__']) {
      expect(lookup.getReadings(key)).toEqual([]);
      expect(lookup.readsSyllable(key, 'jan4')).toBe(false);
      expect(lookup.getShownCharacter(key)).toBeUndefined();
      expect(lookup.isAcceptable(key)).toBe(false);
      expect(lookup.getCharacters(key)).toEqual([]);
    }
  });
});
