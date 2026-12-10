import { describe, expect, it } from 'vitest';
import type { EntrySummary } from '@/configurations/types';
import { idiomSearchParts } from '@/features/idioms/idiomSearchParts';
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

const 牡丹 = createSummary('牛𡁻牡丹', {
  termJyutping: 'ngau4 ziu6 maau5 daan1',
  answer: '唔知花定草',
  answerJyutping: 'm4 zi1 faa1 ding6 cou2',
});

const search = (query: string) =>
  findMatches(
    [啞仔, 賣魚佬, 石罅米, 卡拉OK, 牡丹],
    query,
    idiomSearchParts,
  )?.map(({ term }) => term);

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
    ['after a character that takes two code units', '草', '牛𡁻牡丹'],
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

describe('order', () => {
  const rank = (query: string, ...idioms: Partial<EntrySummary<'idioms'>>[]) =>
    findMatches(
      idioms.map((idiom, index) =>
        createSummary(String(index + 1), {
          term: '天地',
          termJyutping: 'tin1 dei6',
          answer: '日月',
          answerJyutping: 'jat6 jyut6',
          ...idiom,
        }),
      ),
      query,
      idiomSearchParts,
    )?.map(({ fileName }) => fileName);

  // From the worst to the best, each newer than the next one
  const dates = (index: number) => ({
    createdAt: `2026-01-0${9 - index}T00:00:00.000Z`,
  });

  it('should go from the exact term to a match across both parts, whatever their age', () => {
    expect(
      rank(
        '水火',
        { term: '山水', answer: '火石', ...dates(0) },
        { answer: '風水火', ...dates(1) },
        { term: '風水火', ...dates(2) },
        { answer: '水火', ...dates(3) },
        { term: '水火山', ...dates(4) },
        { term: '水火', ...dates(5) },
      ),
    ).toEqual(['6', '5', '4', '3', '2', '1']);
  });

  it('should be the same for Jyutping', () => {
    expect(
      rank(
        'seoi2 fo2',
        {
          termJyutping: 'saan1 seoi2',
          answerJyutping: 'fo2 sek6',
          ...dates(0),
        },
        { answerJyutping: 'fung1 seoi2 fo2', ...dates(1) },
        { termJyutping: 'fung1 seoi2 fo2', ...dates(2) },
        { answerJyutping: 'seoi2 fo2', ...dates(3) },
        { termJyutping: 'seoi2 fo2 saan1', ...dates(4) },
        { termJyutping: 'seoi2 fo2', ...dates(5) },
      ),
    ).toEqual(['6', '5', '4', '3', '2', '1']);
  });

  it.each(['seoi fo', 'seoi2 fo', 'seoifo', 'seoi2fo2'])(
    'should treat "%s" as the exact term',
    (query) => {
      expect(
        rank(
          query,
          { termJyutping: 'seoi2 fo2 saan1', ...dates(0) },
          { termJyutping: 'seoi2 fo2', ...dates(1) },
        ),
      ).toEqual(['2', '1']);
    },
  );

  it('should not treat an incomplete syllable as the exact term', () => {
    expect(
      rank(
        'seoi2 f',
        { termJyutping: 'seoi2 fo2 saan1', ...dates(0) },
        { termJyutping: 'seoi2 fo2', ...dates(1) },
      ),
    ).toEqual(['1', '2']);
  });

  it('should count the best place when a query matches several times', () => {
    expect(
      rank(
        '水',
        { term: '山水', ...dates(0) },
        { term: '水山', answer: '水', ...dates(1) },
        { answer: '山水水', term: '風水水', ...dates(2) },
      ),
    ).toEqual(['2', '1', '3']);
  });

  it('should ignore punctuation', () => {
    expect(
      rank(
        '水火',
        { term: '「水火」山', ...dates(0) },
        { term: '「水」，火', ...dates(1) },
      ),
    ).toEqual(['2', '1']);
  });

  it('should put a match that splits typed letters after any other', () => {
    expect(
      rank(
        'sing',
        { termJyutping: 'si1 ngo5', ...dates(0) },
        { answerJyutping: 'jat6 sing1', ...dates(1) },
      ),
    ).toEqual(['2', '1']);
  });

  it('should use the same order among matches that split typed letters', () => {
    expect(
      rank(
        'seoifo',
        {
          termJyutping: 'saan1 seoi2',
          answerJyutping: 'fo2 sek6',
          ...dates(0),
        },
        { answerJyutping: 'fung1 seoi2 fo2', ...dates(1) },
        { termJyutping: 'fung1 seoi2 fo2', ...dates(2) },
        { answerJyutping: 'seoi2 fo2', ...dates(3) },
        { termJyutping: 'seoi2 fo2 saan1', ...dates(4) },
      ),
    ).toEqual(['5', '4', '3', '2', '1']);
  });

  it('should put the newest first among equally good matches', () => {
    expect(
      rank('水', { term: '水火', ...dates(2) }, { term: '水山', ...dates(0) }),
    ).toEqual(['2', '1']);
  });

  it('should leave the original list alone', () => {
    const entries = [石罅米, 卡拉OK, 啞仔];
    findMatches(entries, '石', idiomSearchParts);
    expect(entries).toEqual([石罅米, 卡拉OK, 啞仔]);
  });
});
