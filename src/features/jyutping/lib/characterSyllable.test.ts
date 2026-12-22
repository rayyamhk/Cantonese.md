import { describe, expect, it } from 'vitest';
import { isCharacterSyllable } from './characterSyllable';

describe('isCharacterSyllable', () => {
  it('should accept a character, a space and a syllable', () => {
    expect(isCharacterSyllable('餐 caan1')).toBe(true);
    expect(isCharacterSyllable('唔 m4')).toBe(true);
    // Outside the CJK Basic block, so two UTF-16 code units
    expect(isCharacterSyllable('𠝹 gaai3')).toBe(true);
  });

  it('should reject anything else', () => {
    expect(isCharacterSyllable('餐')).toBe(false);
    expect(isCharacterSyllable('caan1')).toBe(false);
    expect(isCharacterSyllable('餐caan1')).toBe(false);
    expect(isCharacterSyllable('餐 caan')).toBe(false);
    expect(isCharacterSyllable('餐 caan7')).toBe(false);
    expect(isCharacterSyllable('餐 Caan1')).toBe(false);
    expect(isCharacterSyllable('餐  caan1')).toBe(false);
    expect(isCharacterSyllable('餐 caan1 ')).toBe(false);
    expect(isCharacterSyllable('')).toBe(false);
  });
});
