import { describe, expect, it } from 'vitest';
import { createTestIdiom } from '@/testing/mocks/idioms';
import { toIdiomIndex } from './idiomIndex';

describe('toIdiomIndex', () => {
  it('should group the idioms by the first letter of their Jyutping, from A to Z', () => {
    const idioms = [
      createTestIdiom('豬籠入水', { termJyutping: 'zyu1 lung4 jap6 seoi2' }),
      createTestIdiom('阿崩叫狗', { termJyutping: 'aa3 bang1 giu3 gau2' }),
      createTestIdiom('二打六', { termJyutping: 'ji6 daa2 luk6' }),
      createTestIdiom('牛皮燈籠', { termJyutping: 'ngau4 pei4 dang1 lung4' }),
    ];

    expect(
      toIdiomIndex(idioms).map(({ letter, idioms }) => [
        letter,
        idioms.map(({ term }) => term),
      ]),
    ).toEqual([
      ['A', ['阿崩叫狗']],
      ['J', ['二打六']],
      ['N', ['牛皮燈籠']],
      ['Z', ['豬籠入水']],
    ]);
  });

  it('should order the idioms of a letter by their Jyutping, then by file name', () => {
    const idioms = [
      createTestIdiom('風吹雞蛋殼', {
        termJyutping: 'fung1 ceoi1 gai1 daan6 hok3',
      }),
      createTestIdiom('乙', { termJyutping: 'fo2 kei4 leon4' }),
      createTestIdiom('火麒麟', { termJyutping: 'fo2 kei4 leon4' }),
    ];

    expect(
      toIdiomIndex(idioms).map(({ idioms }) => idioms.map(({ term }) => term)),
    ).toEqual([['乙', '火麒麟', '風吹雞蛋殼']]);
  });

  // Each idiom goes into the HTML of the list page, so it holds only what the
  // index shows and where it leads
  it('should keep only the term, the answer and the file name of each idiom', () => {
    const idiom = createTestIdiom('菠蘿雞', {
      termJyutping: 'bo1 lo4 gai1',
      answer: '靠黐',
    });

    expect(toIdiomIndex([idiom])).toStrictEqual([
      {
        letter: 'B',
        idioms: [{ fileName: '菠蘿雞', term: '菠蘿雞', answer: '靠黐' }],
      },
    ]);
  });
});
