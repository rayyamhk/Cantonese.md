import { describe, expect, it } from 'vitest';
import { ladderSyllables } from './ladderSyllables';
import { pickStarterWord, STARTER_CANDIDATES } from './wordleStarter';

describe('pickStarterWord', () => {
  it('should verify every curated starter candidate exists in ladderSyllables with matching length', () => {
    for (const [length, candidates] of Object.entries(STARTER_CANDIDATES)) {
      for (const syllable of candidates) {
        expect(syllable).toHaveLength(Number(length));
        expect(ladderSyllables[syllable]).toBeTruthy();
      }
    }
  });

  it('should pick a length-matched everyday syllable that never equals today’s target', () => {
    const starterForCaan1 = pickStarterWord('caan1');
    expect(starterForCaan1).toEqual({ character: '山', syllable: 'saan1' });

    // When target IS the first candidate (saan1), moves to the second candidate
    const starterForSaan1 = pickStarterWord('saan1');
    expect(starterForSaan1?.syllable).not.toBe('saan1');
    expect(starterForSaan1?.syllable).toHaveLength(5);
  });

  it('should support every eligible target length (3–6)', () => {
    for (const target of ['si1', 'zou2', 'caan1', 'hoeng1']) {
      const starter = pickStarterWord(target);
      expect(starter).toBeDefined();
      expect(starter!.syllable).toHaveLength(target.length);
      expect(starter!.syllable).not.toBe(target);
    }
  });
});
