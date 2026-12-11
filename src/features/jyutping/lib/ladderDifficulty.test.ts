import { afterEach, describe, expect, it, vi } from 'vitest';
import { readDifficulty, saveDifficulty } from './ladderDifficulty';

const KEY = 'jyutping-ladder-difficulty';

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

const blockStorage = (method: 'getItem' | 'setItem') =>
  vi.spyOn(Storage.prototype, method).mockImplementation(() => {
    throw new Error('The storage is blocked');
  });

describe('readDifficulty', () => {
  it('should be 3 steps before one is chosen', () => {
    expect(readDifficulty()).toBe(3);
  });

  it.each(['3', '4', '5'])('should read %s', (saved) => {
    localStorage.setItem(KEY, saved);

    expect(readDifficulty()).toBe(Number(saved));
  });

  it.each(['', '2', '6', '4.0', ' 4', 'nonsense'])(
    'should be 3 steps when %o is saved',
    (saved) => {
      localStorage.setItem(KEY, saved);

      expect(readDifficulty()).toBe(3);
    },
  );

  it('should be 3 steps when the storage is blocked', () => {
    localStorage.setItem(KEY, '5');
    blockStorage('getItem');

    expect(readDifficulty()).toBe(3);
  });
});

describe('saveDifficulty', () => {
  it('should save a difficulty to read back', () => {
    saveDifficulty(5);

    expect(localStorage.getItem(KEY)).toBe('5');
    expect(readDifficulty()).toBe(5);
  });

  it('should do nothing when the storage is blocked', () => {
    blockStorage('setItem');

    expect(() => saveDifficulty(4)).not.toThrow();
    expect(readDifficulty()).toBe(3);
  });
});
