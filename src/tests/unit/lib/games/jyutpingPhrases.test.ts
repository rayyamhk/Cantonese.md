import { describe, expect, it } from 'vitest';
import { entries } from '@/lib/entries';
import { phrasesFromIdioms } from '@/lib/games/jyutpingPhrases';
import { createSummary } from '../../mocks/summaries';

describe('phrasesFromIdioms', () => {
  it('should make a phrase of the term and one of the answer', () => {
    const idiom = createSummary('啞仔食黃蓮', {
      term: '啞仔食黃蓮',
      termJyutping: 'aa2 zai2 sik6 wong4 lin4',
      answer: '有苦自己知',
      answerJyutping: 'jau5 fu2 zi6 gei2 zi1',
    });

    expect(phrasesFromIdioms([idiom])).toEqual([
      {
        text: '啞仔食黃蓮',
        jyutping: 'aa2 zai2 sik6 wong4 lin4',
        source: { contentType: 'idioms', fileName: '啞仔食黃蓮' },
      },
      {
        text: '有苦自己知',
        jyutping: 'jau5 fu2 zi6 gei2 zi1',
        source: { contentType: 'idioms', fileName: '啞仔食黃蓮' },
      },
    ]);
  });

  const texts = (idioms: ReturnType<typeof createSummary>[]) =>
    phrasesFromIdioms(idioms).map(({ text }) => text);

  it('should leave out a phrase of more than 8 syllables', () => {
    const idiom = createSummary('001', {
      term: '一二三四五六七八',
      termJyutping: 'jat1 ji6 saam1 sei3 ng5 luk6 cat1 baat3',
      answer: '一二三四五六七八九',
      answerJyutping: 'jat1 ji6 saam1 sei3 ng5 luk6 cat1 baat3 gau2',
    });

    expect(texts([idiom])).toEqual(['一二三四五六七八']);
  });

  it('should leave out a phrase with a character that is not Chinese', () => {
    const idiom = createSummary('001', {
      term: '多你一個，少你一個',
      termJyutping: 'do1 nei5 jat1 go3 siu2 nei5 jat1 go3',
      answer: '冇問題',
      answerJyutping: 'mou5 man6 tai4',
    });

    expect(texts([idiom])).toEqual(['冇問題']);
  });

  it('should keep one of the phrases with the same text and reading', () => {
    const idioms = [
      createSummary('001', {
        term: '鬼打鬼',
        termJyutping: 'gwai2 daa2 gwai2',
        answer: '噏得就噏',
        answerJyutping: 'ngap1 dak1 zau6 ngap1',
      }),
      createSummary('002', {
        term: '人打人',
        termJyutping: 'jan4 daa2 jan4',
        answer: '噏得就噏',
        answerJyutping: 'ngap1 dak1 zau6 ngap1',
      }),
    ];

    expect(phrasesFromIdioms(idioms)).toEqual([
      expect.objectContaining({ text: '鬼打鬼' }),
      {
        text: '噏得就噏',
        jyutping: 'ngap1 dak1 zau6 ngap1',
        source: { contentType: 'idioms', fileName: '001' },
      },
      expect.objectContaining({ text: '人打人' }),
    ]);
  });

  it('should keep phrases with the same text but different readings', () => {
    const idioms = [
      createSummary('001', { term: '行行', termJyutping: 'hang4 hang4' }),
      createSummary('002', { term: '行行', termJyutping: 'hong4 hong4' }),
    ];

    expect(
      phrasesFromIdioms(idioms)
        .filter(({ text }) => text === '行行')
        .map(({ jyutping }) => jyutping),
    ).toEqual(['hang4 hang4', 'hong4 hong4']);
  });

  it('should give the real idioms one syllable for each character', () => {
    const phrases = phrasesFromIdioms(
      entries.list('idioms', { skipInvalid: true }),
    );

    expect(phrases.length).toBeGreaterThan(0);
    for (const { text, jyutping } of phrases) {
      expect(jyutping.split(' '), text).toHaveLength([...text].length);
    }
  });
});
