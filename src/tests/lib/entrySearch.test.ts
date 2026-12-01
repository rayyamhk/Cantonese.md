import { describe, expect, it } from 'vitest';
import { findMatches } from '@/lib/entrySearch';
import { createSummary } from '../mocks/summaries';

const 啞仔 = createSummary('啞仔食黃蓮', {
  termJyutping: 'aa2 zai2 sik6 wong4 lin4',
  answer: '有苦自己知',
  answerJyutping: 'jau5 fu2 zi6 gei2 zi1',
});
const 賣魚佬 = createSummary('賣魚佬沖涼', {
  termJyutping: 'maai6 jyu4 lou2 cung1 loeng4',
  answer: '冇聲氣',
  answerJyutping: 'mou5 seng1 hei3',
});
const 石罅米 = createSummary('石罅米', {
  termJyutping: 'sek6 laa3 mai5',
  answer: '畀雞啄',
  answerJyutping: 'bei2 gai1 doek3',
});

const 卡拉OK = createSummary('卡拉OK，唱歌', {
  termJyutping: 'kaa1 laai1 ou1 kei1 coeng3 go1',
  answer: '大聲',
  answerJyutping: 'daai6 seng1',
});

const search = (query: string) =>
  findMatches([啞仔, 賣魚佬, 石罅米, 卡拉OK], query)?.map(({ term }) => term);

describe('query', () => {
  it.each(['', ' ', '　', '，', '──', '...'])(
    'should be missing when it is "%s"',
    (query) => {
      expect(search(query)).toBeUndefined();
    },
  );

  it('should find nothing when no entry matches', () => {
    expect(search('阿茂整餅')).toEqual([]);
  });
});

describe('text', () => {
  it.each([
    ['in the term', '仔食', '啞仔食黃蓮'],
    ['in the answer', '聲氣', '賣魚佬沖涼'],
    ['across the term and the answer', '米畀', '石罅米'],
    ['of the whole idiom', '石罅米畀雞啄', '石罅米'],
    ['with a dash', '石罅米──畀雞啄', '石罅米'],
    ['with a dash and spaces', '石罅米 ── 畀雞啄', '石罅米'],
    ['with a comma', '石罅米，畀雞啄', '石罅米'],
    ['with spaces', '  石罅 米  ', '石罅米'],
    ['in quotation marks', '「石罅米」', '石罅米'],
    ['with a full-width letter', '卡拉ＯＫ', '卡拉OK，唱歌'],
    ['with a small letter', '卡拉ok', '卡拉OK，唱歌'],
    ['without the punctuation of the entry', 'OK唱歌', '卡拉OK，唱歌'],
  ])('should match %s', (_, query, term) => {
    expect(search(query)).toEqual([term]);
  });

  it.each(['啞食', '罅石'])('should not match "%s"', (query) => {
    expect(search(query)).toEqual([]);
  });
});

describe('Jyutping', () => {
  it.each([
    ['a syllable', 'zai2', '啞仔食黃蓮'],
    ['several syllables', 'zai2 sik6', '啞仔食黃蓮'],
    ['the beginning of a syllable', 'loen', '賣魚佬沖涼'],
    ['an incomplete last syllable', 'aa2 za', '啞仔食黃蓮'],
    ['a syllable of the answer', 'hei3', '賣魚佬沖涼'],
    ['syllables across the term and the answer', 'mai5 bei2', '石罅米'],
    ['capital letters', 'AA2 Zai2', '啞仔食黃蓮'],
    ['extra spaces', '  aa2   zai2 ', '啞仔食黃蓮'],
    ['no tones', 'aa zai sik', '啞仔食黃蓮'],
    ['some tones', 'aa zai2 sik', '啞仔食黃蓮'],
    ['no spaces', 'aa2zai2sik6', '啞仔食黃蓮'],
    ['some spaces', 'aa2 zai2sik6', '啞仔食黃蓮'],
    ['neither tones nor spaces', 'aazaisik', '啞仔食黃蓮'],
    ['a space at the end', 'zai ', '啞仔食黃蓮'],
    ['an incomplete last syllable without tones', 'aa z', '啞仔食黃蓮'],
    ['an incomplete last syllable without spaces', 'aa2z', '啞仔食黃蓮'],
    ['full-width letters and digits', 'ａａ２　ｚａｉ２', '啞仔食黃蓮'],
    ['other signs between syllables', 'aa2-zai2, sik6', '啞仔食黃蓮'],
    ['signs around it', '(aa2 zai2)', '啞仔食黃蓮'],
    ['neither across the term and the answer', 'maibei', '石罅米'],
  ])('should match %s', (_, query, term) => {
    expect(search(query)).toEqual([term]);
  });

  it.each([
    ['the middle of a syllable', 'ai2'],
    ['another tone', 'zai3'],
    ['another tone without spaces', 'aa3zai2'],
    ['a tone after an incomplete syllable', 'a2'],
    ['an incomplete syllable before another', 'a zai2'],
    ['an incomplete toneless syllable before another', 'a zai'],
    ['a space in the middle of a syllable', 'za i'],
    ['an incomplete syllable before another without spaces', 'azai'],
    ['initials', 'azsw'],
    ['two tones', 'aa22'],
    ['a tone that does not exist', 'aa7'],
    ['a mix of Jyutping and text', 'aa2 仔'],
    ['syllables that are not next to each other', 'aa2 sik6'],
    ['only a tone', '2'],
  ])('should not match %s', (_, query) => {
    expect(search(query)).toEqual([]);
  });
});
