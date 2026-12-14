import { describe, expect, it } from 'vitest';
import { buildSyllableDictionary, indexSyllables } from './syllables';

describe('buildSyllableDictionary and indexSyllables', () => {
  it('should build entries in table order and keep each syllable’s characters in readings order', () => {
    const readings = {
      人: ['jan4', 'jan2'],
      仁: ['jan4'],
      𡁻: ['ziu6'],
    };
    const table = {
      jan2: null,
      jan4: '人',
      ziu6: '𡁻',
    };

    const dictionary = buildSyllableDictionary(readings, table);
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
