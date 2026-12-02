// @vitest-environment node

import { describe, expect, it } from 'vitest';
import {
  IdiomFrontmatterSchema,
  type IdiomFrontmatter,
} from '@/configurations/schemas/idioms';

const getProblems = (overrides: Partial<IdiomFrontmatter>) => {
  const { error } = IdiomFrontmatterSchema.safeParse({
    id: 'aaaaaaaaaaaa',
    term: '菠蘿雞',
    termJyutping: 'bo1 lo4 gai1',
    answer: '靠黐',
    answerJyutping: 'kaau3 ci1',
    explanation: '形容人靠佔人便宜得到好處。',
    ...overrides,
  });

  return (error?.issues ?? []).map(({ path, message }) =>
    [...path, message].join(': '),
  );
};

describe.each([
  ['termJyutping', 'term'],
  ['answerJyutping', 'answer'],
] as const)('%s', (jyutpingField, textField) => {
  // Each with as many characters as syllables
  it.each([
    ['m4', '唔'],
    ['ngaang6', '硬'],
    ['bo1 lo4 gai1', '菠蘿雞'],
    ['si1 si2 si3 si4 si5 si6', '詩史試時市事'],
  ])('should accept "%s"', (jyutping, text) => {
    expect(
      getProblems({ [jyutpingField]: jyutping, [textField]: text }),
    ).toEqual([]);
  });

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
    expect(getProblems({ [jyutpingField]: jyutping })).toEqual([
      `${jyutpingField}: Invalid Jyutping format`,
    ]);
  });
});

describe.each([
  ['term', 'termJyutping'],
  ['answer', 'answerJyutping'],
] as const)('%s and %s', (textField, jyutpingField) => {
  it('should accept one syllable per character, whatever the punctuation', () => {
    expect(
      getProblems({
        [textField]: '多你一個唔多，少你一個唔少',
        [jyutpingField]: 'do1 nei5 jat1 go3 m4 do1 siu2 nei5 jat1 go3 m4 siu2',
      }),
    ).toEqual([]);
  });

  it.each([
    ['a missing syllable', 'bo1 lo4', 2],
    ['an extra syllable', 'bo1 lo4 gai1 gai1', 4],
  ])('should reject Jyutping with %s', (_, jyutping, count) => {
    expect(
      getProblems({ [textField]: '菠蘿雞', [jyutpingField]: jyutping }),
    ).toEqual([
      `${jyutpingField}: Has ${count} syllables for the 3 characters of ${textField}`,
    ]);
  });
});

describe('id', () => {
  it.each(['abcdefghijkl', 'ABCDEFGHIJKL', '012345678901', 'iRNL7TmVZbOW'])(
    'should accept "%s"',
    (id) => {
      expect(getProblems({ id })).toEqual([]);
    },
  );

  it.each([
    ['is empty', ''],
    ['is too short', 'iRNL7TmVZbO'],
    ['is too long', 'iRNL7TmVZbOWx'],
    ['has text before it', '菠iRNL7TmVZbOW'],
    ['has text after it', 'iRNL7TmVZbOW蘿'],
    ['has another line', 'iRNL7TmVZbOW\n菠'],
    ['contains a space', 'iRNL7 mVZbOW'],
    ['contains a hyphen', 'iRNL7-mVZbOW'],
    ['contains an underscore', 'iRNL7_mVZbOW'],
    ['contains Chinese', 'iRNL7菠mVZbOW'],
  ])('should reject an id that %s', (_, id) => {
    expect(getProblems({ id })).toEqual(['id: Invalid ID format']);
  });
});
