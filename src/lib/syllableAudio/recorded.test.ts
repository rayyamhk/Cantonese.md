import { describe, expect, it } from 'vitest';
import { isRecorded } from './recorded';

describe('isRecorded', () => {
  it('should be true for a syllable with a clip, in the chart or not', () => {
    expect(isRecorded('aa5')).toBe(true);
    expect(isRecorded('gep3')).toBe(true);
  });

  it('should be false for a syllable with no clip, in the chart or not', () => {
    expect(isRecorded('bon2')).toBe(false);
    expect(isRecorded('meu1')).toBe(false);
  });

  it('should be false for what is not a syllable', () => {
    expect(isRecorded('aa')).toBe(false);
    expect(isRecorded('aa7')).toBe(false);
    expect(isRecorded('')).toBe(false);
  });
});
