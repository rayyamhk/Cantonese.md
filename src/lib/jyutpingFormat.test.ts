// @vitest-environment node

import { describe, expect, it } from 'vitest';
import { JyutpingSchema } from './jyutpingFormat';

describe('JyutpingSchema', () => {
  it.each(['m4', 'ngaang6', 'bo1 lo4 gai1', 'si1 si2 si3 si4 si5 si6'])(
    'should accept "%s"',
    (jyutping) => {
      expect(JyutpingSchema.safeParse(jyutping).success).toBe(true);
    },
  );

  it.each([
    ['nothing', ''],
    ['text before it', '菠 bo1 lo4'],
    ['text after it', 'bo1 lo4 蘿'],
    ['a space before it', ' bo1 lo4'],
    ['a space after it', 'bo1 lo4 '],
    ['no tone at first', 'bo lo4'],
    ['no tone later', 'bo1 lo'],
    ['tone 0 at first', 'bo0 lo4'],
    ['tone 0 later', 'bo1 lo0'],
    ['tone 7 at first', 'bo7 lo4'],
    ['tone 7 later', 'bo1 lo7'],
    ['two tones', 'bo11 lo4'],
    ['only a tone at first', '1 lo4'],
    ['only a tone later', 'bo1 4'],
    ['a capital at first', 'Bo1 lo4'],
    ['a capital later', 'bo1 Lo4'],
    ['a syllable that is too long at first', 'bolokaau1 lo4'],
    ['a syllable that is too long later', 'bo1 bolokaau4'],
    ['no space between syllables', 'bo1lo4'],
    ['two spaces between syllables', 'bo1  lo4'],
    ['a full-width space between syllables', 'bo1　lo4'],
    ['a tab between syllables', 'bo1\tlo4'],
    ['a line break between syllables', 'bo1\nlo4'],
    ['a comma between syllables', 'bo1,lo4'],
    ['a hyphen between syllables', 'bo1-lo4'],
  ])('should reject Jyutping with %s', (_, jyutping) => {
    expect(JyutpingSchema.safeParse(jyutping).error?.issues).toEqual([
      expect.objectContaining({ message: 'Invalid Jyutping format' }),
    ]);
  });
});
