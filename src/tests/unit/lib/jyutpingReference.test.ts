import ToJyutping from 'to-jyutping';
import { describe, expect, it } from 'vitest';
import { TONES, TRICKY_SPELLINGS } from '@/lib/jyutpingReference';

describe('jyutpingReference', () => {
  it('should show the six tones on one syllable, in order', () => {
    expect(TONES.map(({ character }) => character).join('')).toBe(
      '詩史試時市事',
    );
    expect(TONES.map(({ tone }) => tone)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(TONES.map(({ syllable }) => syllable)).toEqual([
      'si1',
      'si2',
      'si3',
      'si4',
      'si5',
      'si6',
    ]);
  });

  it('should show the spellings readers trip on', () => {
    expect(TRICKY_SPELLINGS.map(({ label }) => label)).toEqual([
      'z、c、s 定 j',
      'oe 定 eo',
      'yu',
      'aa 定 a',
      '-p、-t、-k 結尾',
    ]);
  });

  // A typo in the table would teach a wrong spelling
  it.each([...TONES, ...TRICKY_SPELLINGS.flatMap(({ examples }) => examples)])(
    'should read $character as $syllable, as to-jyutping does',
    ({ character, syllable }) => {
      expect(ToJyutping.getJyutpingList(character)).toEqual([
        [character, syllable],
      ]);
    },
  );
});
