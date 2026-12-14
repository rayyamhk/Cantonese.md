import { describe, expect, it } from 'vitest';
import { addresses } from '@/lib/addresses';
import {
  buildWordleDictionary,
  createWordle,
  submitGuess,
} from './jyutpingWordle';
import type { LadderSyllables } from './ladderMap';
import {
  getCloseGuessNotes,
  getToneFamily,
  getWordleHomophones,
  getWordleMinimalPairs,
  getWordleReportUrl,
  getWordleShareText,
} from './wordleBreakdown';

const sampleTable: LadderSyllables = {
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
      㺗: ['fei1'],
      妃: ['fei1'],
      婓: ['fei1'],
      非: ['fei1'],
      飛: ['fei1'],
      喰: ['caan1'],
      湌: ['caan1'],
      餐: ['caan1'],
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

    const tones = getToneFamily(target, sampleTable);
    expect(tones.map((t) => t.syllable)).toContain('caan2');
    expect(tones.map((t) => t.syllable)).toContain('caan4');
    expect(tones.every((t) => t.syllable !== 'caan1')).toBe(true);

    const pairs = getWordleMinimalPairs(target, sampleTable);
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
      sampleTable,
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
      sampleTable,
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
      sampleTable,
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
      sampleTable,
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
    餐: ['caan1'],
    山: ['saan1'],
    殘: ['caan4'],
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
      getCloseGuessNotes([guess('lei5'), guess('nei2'), guess('hou2')], 'nei5'),
    ).toEqual([
      { guesses: ['lei5'], explanation: '好多人將 n 讀成 l。' },
      { guesses: ['nei2'], explanation: '2 升到高（史），5 升到中（市）。' },
    ]);
  });

  it('should give lei2 both letter and tone explanations for nei5', () => {
    expect(getCloseGuessNotes([guess('lei2')], 'nei5')).toEqual([
      { guesses: ['lei2'], explanation: '好多人將 n 讀成 l。' },
      { guesses: ['lei2'], explanation: '2 升到高（史），5 升到中（市）。' },
    ]);
  });

  it('should group guesses sharing an explanation once in guessed order and ignore the answer itself', () => {
    expect(
      getCloseGuessNotes([guess('hou4'), guess('hou2'), guess('hou3')], 'hou3'),
    ).toEqual([
      {
        guesses: ['hou4', 'hou2'],
        explanation: '同「試」一樣，係第 3 聲。',
      },
    ]);
  });
});
