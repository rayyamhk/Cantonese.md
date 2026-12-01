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

const search = (query: string) =>
  findMatches([啞仔, 賣魚佬, 石罅米], query)?.map(({ term }) => term);

describe('query', () => {
  it.each(['', ' ', '　'])('should be missing when it is "%s"', (query) => {
    expect(search(query)).toBeUndefined();
  });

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
  ])('should match %s', (_, query, term) => {
    expect(search(query)).toEqual([term]);
  });

  it.each([
    ['the middle of a syllable', 'ai2'],
    ['another tone', 'zai3'],
    ['an incomplete syllable before another', 'a zai2'],
    ['syllables that are not next to each other', 'aa2 sik6'],
    ['only a tone', '2'],
  ])('should not match %s', (_, query) => {
    expect(search(query)).toEqual([]);
  });
});
