import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildWordleDictionary,
  createWordle,
  submitGuess,
} from './jyutpingWordle';
import { clearSavedWordle, getSavedWordle, saveWordle } from './savedWordle';

const dict = buildWordleDictionary({
  caan1: { shown: '餐', characters: '餐' },
  saan1: { shown: '山', characters: '山' },
  zou2: { shown: '早', characters: '早' },
});
const target = { character: '餐', syllable: 'caan1' };

beforeEach(() => {
  localStorage.clear();
});

describe('savedWordle', () => {
  it('should restore in-progress and finished guesses for the same day and target', () => {
    const initial = createWordle(target);
    const step1 = submitGuess(initial, 'saan1', dict);
    saveWordle('2026-12-14', step1.state);

    const restored = getSavedWordle('2026-12-14', target, dict);
    expect(restored?.guesses.map((g) => g.syllable)).toEqual(['saan1']);
    expect(restored?.status).toBe('playing');

    const step2 = submitGuess(step1.state, 'caan1', dict);
    saveWordle('2026-12-14', step2.state);
    const finished = getSavedWordle('2026-12-14', target, dict);
    expect(finished?.status).toBe('won');
  });

  it('should ignore saved state from another day, replaced target, or corrupt JSON', () => {
    const step1 = submitGuess(createWordle(target), 'saan1', dict);
    saveWordle('2026-12-13', step1.state);

    expect(getSavedWordle('2026-12-14', target, dict)).toBeUndefined();
    expect(
      getSavedWordle('2026-12-13', { character: '早', syllable: 'zou2' }, dict),
    ).toBeUndefined();

    localStorage.setItem('jyutping-wordle:daily', '{not-json');
    expect(getSavedWordle('2026-12-14', target, dict)).toBeUndefined();
  });

  it('should clear the saved board', () => {
    const step1 = submitGuess(createWordle(target), 'saan1', dict);
    saveWordle('2026-12-14', step1.state);

    clearSavedWordle();

    expect(getSavedWordle('2026-12-14', target, dict)).toBeUndefined();
    expect(localStorage.getItem('jyutping-wordle:daily')).toBeNull();
  });
});
