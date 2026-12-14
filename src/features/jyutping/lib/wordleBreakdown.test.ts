import { describe, expect, it } from 'vitest';
import { addresses } from '@/lib/addresses';
import {
  buildWordleDictionary,
  createWordle,
  submitGuess,
} from './jyutpingWordle';
import type { ShownCharacters } from './syllables';
import {
  getCloseGuessNotes,
  getToneFamily,
  getWordleHomophones,
  getWordleMinimalPairs,
  getWordleReportUrl,
  getWordleShareText,
} from './wordleBreakdown';

const sampleShownCharacters: ShownCharacters = {
  caan1: '餐',
  caan2: '產',
  caan4: '殘',
  can1: '親',
  goeng1: '姜',
  gong1: '江',
  saan1: '山',
  san1: '身',
  saam1: '三',
  sou1: '蘇',
  sau1: '收',
  zoeng6: '象',
  zong6: '撞',
};

describe('getWordleHomophones', () => {
  it('should place the featured character first and keep only Big5 first-level homophones', () => {
    const dict = buildWordleDictionary({
      fei1: { shown: '飛', characters: '㺗妃婓非飛' },
      caan1: { shown: '餐', characters: '喰湌餐' },
    });

    expect(
      getWordleHomophones({ character: '飛', syllable: 'fei1' }, dict),
    ).toEqual(['飛', '妃', '非']);
    expect(
      getWordleHomophones({ character: '餐', syllable: 'caan1' }, dict),
    ).toEqual(['餐']);
  });
});

describe('getToneFamily and getWordleMinimalPairs', () => {
  it('should find same-letters tone contrasts and prioritized minimal pairs for caan1', () => {
    const target = { character: '餐', syllable: 'caan1' };

    const tones = getToneFamily(target, sampleShownCharacters);
    expect(tones.map((t) => t.syllable)).toContain('caan2');
    expect(tones.map((t) => t.syllable)).toContain('caan4');
    expect(tones.every((t) => t.syllable !== 'caan1')).toBe(true);

    const pairs = getWordleMinimalPairs(target, sampleShownCharacters);
    // Vowel-length minimal pair caan1 餐 vs can1 親 comes first!
    expect(pairs[0]).toEqual({
      character: '親',
      syllable: 'can1',
      label: '長短元音',
      reason: 'aa 長（三），a 短（心）。',
    });
    expect(pairs.length).toBeLessThanOrEqual(4);

    // Confusable final contrast: goeng1 姜 vs gong1 江
    const goengPairs = getWordleMinimalPairs(
      {
        character: '姜',
        syllable: 'goeng1',
      },
      sampleShownCharacters,
    );
    expect(goengPairs).toContainEqual({
      character: '江',
      syllable: 'gong1',
      label: '韻母對比',
    });
  });

  it('should attach commonMistakes reasons in either direction and omit reason when none applies', () => {
    const saanPairs = getWordleMinimalPairs(
      {
        character: '山',
        syllable: 'saan1',
      },
      sampleShownCharacters,
    );
    expect(saanPairs).toContainEqual({
      character: '身',
      syllable: 'san1',
      label: '長短元音',
      reason: 'aa 長（三），a 短（心）。',
    });
    expect(saanPairs).toContainEqual({
      character: '三',
      syllable: 'saam1',
      label: '韻尾對比',
      reason: '收 m 要合埋嘴（三），收 n 唔使（山）。',
    });

    // Reverse direction: sou1 → sau1 gets au/ou explanation from commonMistakes
    const souPairs = getWordleMinimalPairs(
      {
        character: '蘇',
        syllable: 'sou1',
      },
      sampleShownCharacters,
    );
    expect(souPairs).toContainEqual(
      expect.objectContaining({
        syllable: 'sau1',
        reason: '「口」嗰個音寫 au，「好」寫 ou。',
      }),
    );

    // No commonMistakes rule for zoeng6 ↔ zong6 → keeps label only
    const zoengPairs = getWordleMinimalPairs(
      {
        character: '象',
        syllable: 'zoeng6',
      },
      sampleShownCharacters,
    );
    expect(zoengPairs).toContainEqual({
      character: '撞',
      syllable: 'zong6',
      label: '韻母對比',
    });
  });
});

describe('getWordleShareText and getWordleReportUrl', () => {
  const dict = buildWordleDictionary({
    caan1: { shown: '餐', characters: '餐' },
    saan1: { shown: '山', characters: '山' },
    caan4: { shown: '殘', characters: '殘' },
  });

  it('should format a spoiler-free emoji grid share text', () => {
    const target = { character: '餐', syllable: 'caan1' };
    const r1 = submitGuess(createWordle(target), 'saan1', dict);
    const r2 = submitGuess(r1.state, 'caan1', dict);

    const text = getWordleShareText('2026-12-14', r2.state);
    expect(text).toBe(
      [
        '粵拼Wordle | Cantonese.md',
        '第 348 題・2026年12月14日・2/6',
        '⬜🟩🟩🟩🟩',
        '🟩🟩🟩🟩🟩',
        addresses.jyutpingWordle.shareUrl,
      ].join('\n'),
    );
    expect(text).not.toContain('餐');
    expect(text).not.toContain('caan1');
  });

  it('should create a prefilled error report link for 粵拼Wordle', () => {
    const url = getWordleReportUrl({ character: '餐', syllable: 'caan1' });
    expect(url).toContain('template=jyutping_error.md');
    expect(decodeURIComponent(url)).toContain('出處：粵拼Wordle');
  });
});

describe('getCloseGuessNotes', () => {
  const guess = (syllable: string) => ({ syllable, tiles: [] });

  it('should explain close letter and tone guesses for nei5 and skip unrelated guesses', () => {
    expect(
      getCloseGuessNotes([guess('lei5'), guess('nei2'), guess('hou2')], {
        character: '你',
        syllable: 'nei5',
      }),
    ).toEqual([
      { guesses: ['lei5'], explanation: '好多人將 n 讀成 l。' },
      { guesses: ['nei2'], explanation: '2 升到高（史），5 升到中（市）。' },
    ]);
  });

  it('should give lei2 both letter and tone explanations for nei5', () => {
    expect(
      getCloseGuessNotes([guess('lei2')], {
        character: '你',
        syllable: 'nei5',
      }),
    ).toEqual([
      { guesses: ['lei2'], explanation: '好多人將 n 讀成 l。' },
      { guesses: ['lei2'], explanation: '2 升到高（史），5 升到中（市）。' },
    ]);
  });

  it('should group guesses sharing an explanation once in guessed order and ignore the answer itself', () => {
    expect(
      getCloseGuessNotes([guess('hou4'), guess('hou2'), guess('hou3')], {
        character: '好',
        syllable: 'hou3',
      }),
    ).toEqual([
      {
        guesses: ['hou4', 'hou2'],
        explanation: '「好」同「試」一樣，係第 3 聲。',
      },
    ]);
  });

  it('should name the answer character for wrong tones, avoid comparing with itself, and keep stopped-coda rules unchanged', () => {
    expect(
      getCloseGuessNotes([guess('ji6'), guess('ji4')], {
        character: '椅',
        syllable: 'ji2',
      }),
    ).toEqual([
      {
        guesses: ['ji6', 'ji4'],
        explanation: '「椅」同「史」一樣，係第 2 聲。',
      },
    ]);

    expect(
      getCloseGuessNotes([guess('si1')], { character: '時', syllable: 'si4' }),
    ).toEqual([{ guesses: ['si1'], explanation: '「時」係第 4 聲。' }]);

    expect(
      getCloseGuessNotes([guess('si1')], { character: '市', syllable: 'si5' }),
    ).toEqual([{ guesses: ['si1'], explanation: '「市」係第 5 聲。' }]);

    expect(
      getCloseGuessNotes([guess('zoek2')], {
        character: '着',
        syllable: 'zoek6',
      }),
    ).toEqual([
      { guesses: ['zoek2'], explanation: '收 p、t、k，通常係 1、3、6 聲。' },
    ]);
  });
});
