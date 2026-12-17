import { describe, expect, it } from 'vitest';
import { addresses } from '@/lib/addresses';
import { buildJyutdleDictionary, createJyutdle, submitGuess } from './jyutdle';
import { getJyutdleReportUrl, getJyutdleShareText } from './jyutdleBreakdown';

describe('getJyutdleShareText and getJyutdleReportUrl', () => {
  const dict = buildJyutdleDictionary({
    caan1: { shown: '餐', characters: '餐' },
    saan1: { shown: '山', characters: '山' },
    caan4: { shown: '殘', characters: '殘' },
  });

  it('should format a spoiler-free emoji grid share text', () => {
    const target = { character: '餐', syllable: 'caan1' };
    const r1 = submitGuess(createJyutdle(target), 'saan1', dict);
    const r2 = submitGuess(r1.state, 'caan1', dict);

    const text = getJyutdleShareText('2026-12-14', r2.state);
    expect(text).toBe(
      [
        '粵拼Jyutdle | Cantonese.md',
        '第 348 題・2026年12月14日・2/6',
        '⬜🟩🟩🟩🟩',
        '🟩🟩🟩🟩🟩',
        addresses.jyutdle.shareUrl,
      ].join('\n'),
    );
    expect(text).not.toContain('餐');
    expect(text).not.toContain('caan1');
    expect(text).not.toContain('輔助');
  });

  it('should append ・輔助 to the score line only when the day was assisted', () => {
    const target = { character: '餐', syllable: 'caan1' };
    const r1 = submitGuess(createJyutdle(target), 'saan1', dict, {
      assisted: true,
    });
    const r2 = submitGuess(r1.state, 'caan1', dict);

    const text = getJyutdleShareText('2026-12-14', r2.state);
    expect(text).toBe(
      [
        '粵拼Jyutdle | Cantonese.md',
        '第 348 題・2026年12月14日・2/6・輔助',
        '⬜🟩🟩🟩🟩',
        '🟩🟩🟩🟩🟩',
        addresses.jyutdle.shareUrl,
      ].join('\n'),
    );
  });

  it('should create a prefilled error report link for Jyutdle', () => {
    const url = getJyutdleReportUrl({ character: '餐', syllable: 'caan1' });
    expect(url).toContain('template=jyutping_error.md');
    expect(decodeURIComponent(url)).toContain('出處：Jyutdle');
  });
});
