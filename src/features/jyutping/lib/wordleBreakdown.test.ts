import { describe, expect, it } from 'vitest';
import { addresses } from '@/lib/addresses';
import {
  buildWordleDictionary,
  createWordle,
  submitGuess,
} from './jyutpingWordle';
import { getWordleReportUrl, getWordleShareText } from './wordleBreakdown';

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
