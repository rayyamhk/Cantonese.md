import { describe, expect, it } from 'vitest';
import { isChartSyllable } from './jyutpingChart';

describe('isChartSyllable', () => {
  it('should accept syllables built from an initial, a final and a tone in 粵拼對照表', () => {
    expect(isChartSyllable('gaa3')).toBe(true);
    expect(isChartSyllable('aa1')).toBe(true);
    expect(isChartSyllable('m4')).toBe(true);
    expect(isChartSyllable('ng5')).toBe(true);
  });

  it('should reject syllables the table cannot build', () => {
    expect(isChartSyllable('gep6')).toBe(false);
    expect(isChartSyllable('meu1')).toBe(false);
    expect(isChartSyllable('ga3')).toBe(false);
    expect(isChartSyllable('gaa')).toBe(false);
  });
});
