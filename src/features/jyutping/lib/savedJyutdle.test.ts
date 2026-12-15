import { beforeEach, describe, expect, it } from 'vitest';
import { buildJyutdleDictionary, createJyutdle, submitGuess } from './jyutdle';
import {
  clearSavedJyutdle,
  getSavedJyutdle,
  saveJyutdle,
} from './savedJyutdle';

const dict = buildJyutdleDictionary({
  caan1: { shown: '餐', characters: '餐' },
  saan1: { shown: '山', characters: '山' },
  zou2: { shown: '早', characters: '早' },
});
const target = { character: '餐', syllable: 'caan1' };

beforeEach(() => {
  localStorage.clear();
});

describe('savedJyutdle', () => {
  it('should restore in-progress and finished guesses for the same day and target', () => {
    const initial = createJyutdle(target);
    const step1 = submitGuess(initial, 'saan1', dict);
    saveJyutdle('2026-12-14', step1.state);

    const restored = getSavedJyutdle('2026-12-14', target, dict);
    expect(restored?.guesses.map((g) => g.syllable)).toEqual(['saan1']);
    expect(restored?.status).toBe('playing');

    const step2 = submitGuess(step1.state, 'caan1', dict);
    saveJyutdle('2026-12-14', step2.state);
    const finished = getSavedJyutdle('2026-12-14', target, dict);
    expect(finished?.status).toBe('won');
  });

  it('should ignore saved state from another day, replaced target, or corrupt JSON', () => {
    const step1 = submitGuess(createJyutdle(target), 'saan1', dict);
    saveJyutdle('2026-12-13', step1.state);

    expect(getSavedJyutdle('2026-12-14', target, dict)).toBeUndefined();
    expect(
      getSavedJyutdle(
        '2026-12-13',
        { character: '早', syllable: 'zou2' },
        dict,
      ),
    ).toBeUndefined();

    localStorage.setItem('jyutdle:daily', '{not-json');
    expect(getSavedJyutdle('2026-12-14', target, dict)).toBeUndefined();
  });

  it('should clear the saved board', () => {
    const step1 = submitGuess(createJyutdle(target), 'saan1', dict);
    saveJyutdle('2026-12-14', step1.state);

    clearSavedJyutdle();

    expect(getSavedJyutdle('2026-12-14', target, dict)).toBeUndefined();
    expect(localStorage.getItem('jyutdle:daily')).toBeNull();
  });

  it('should save and restore an assisted board for the same day', () => {
    const step1 = submitGuess(createJyutdle(target), 'saan1', dict, {
      assisted: true,
    });
    saveJyutdle('2026-12-14', step1.state);

    const restored = getSavedJyutdle('2026-12-14', target, dict);
    expect(restored?.guesses.map((g) => g.syllable)).toEqual(['saan1']);
    expect(restored?.assisted).toBe(true);
  });

  it('should read a board saved before the assisted field as not assisted without resetting', () => {
    localStorage.setItem(
      'jyutdle:daily',
      JSON.stringify({
        day: '2026-12-14',
        target: '餐 caan1',
        guesses: ['saan1'],
      }),
    );

    const restored = getSavedJyutdle('2026-12-14', target, dict);
    expect(restored?.guesses.map((g) => g.syllable)).toEqual(['saan1']);
    expect(restored?.assisted).toBeFalsy();
  });

  it('should not carry an assisted mark over to another day', () => {
    const step1 = submitGuess(createJyutdle(target), 'saan1', dict, {
      assisted: true,
    });
    saveJyutdle('2026-12-13', step1.state);

    expect(getSavedJyutdle('2026-12-14', target, dict)).toBeUndefined();
  });
});
