import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  readBestScore,
  saveBestScore,
  subscribeToBestScore,
} from '@/lib/bestScore';

const KEY = 'guess-best-score';

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

const blockStorage = (method: 'getItem' | 'setItem') =>
  vi.spyOn(Storage.prototype, method).mockImplementation(() => {
    throw new Error('The storage is blocked');
  });

describe('readBestScore', () => {
  it('should have none before a round is finished', () => {
    expect(readBestScore()).toBeNull();
  });

  it.each(['0', '7', '10'])('should read %s', (saved) => {
    localStorage.setItem(KEY, saved);

    expect(readBestScore()).toBe(Number(saved));
  });

  it.each(['', 'nonsense', '-1', '11', '3.5', ' 7', '7x'])(
    'should have none when %o is saved',
    (saved) => {
      localStorage.setItem(KEY, saved);

      expect(readBestScore()).toBeNull();
    },
  );

  it('should have none when the storage cannot be read', () => {
    localStorage.setItem(KEY, '7');
    blockStorage('getItem');

    expect(readBestScore()).toBeNull();
  });
});

describe('saveBestScore', () => {
  it('should save the first score, and call it a new best unless it is 0', () => {
    expect(saveBestScore(6)).toBe(true);
    expect(readBestScore()).toBe(6);

    localStorage.clear();

    expect(saveBestScore(0)).toBe(false);
    expect(readBestScore()).toBe(0);
  });

  it('should save a higher score as a new best', () => {
    localStorage.setItem(KEY, '6');

    expect(saveBestScore(8)).toBe(true);
    expect(readBestScore()).toBe(8);
  });

  it.each([5, 6])('should keep 6 over %i', (score) => {
    localStorage.setItem(KEY, '6');

    expect(saveBestScore(score)).toBe(false);
    expect(readBestScore()).toBe(6);
  });

  it('should replace an invalid value', () => {
    localStorage.setItem(KEY, 'nonsense');

    expect(saveBestScore(3)).toBe(true);
    expect(readBestScore()).toBe(3);
  });

  it('should claim no new best when the storage cannot be written', () => {
    blockStorage('setItem');

    expect(saveBestScore(9)).toBe(false);
    expect(readBestScore()).toBeNull();
  });
});

describe('subscribeToBestScore', () => {
  it('should tell when this page saves a new best, until it stops', () => {
    const onChange = vi.fn();
    const stop = subscribeToBestScore(onChange);

    saveBestScore(4);
    expect(onChange).toHaveBeenCalledTimes(1);

    saveBestScore(2); // Not a new best
    expect(onChange).toHaveBeenCalledTimes(1);

    stop();
    saveBestScore(9);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('should tell when another tab saves a best score', () => {
    const onChange = vi.fn();
    const stop = subscribeToBestScore(onChange);

    dispatchEvent(new StorageEvent('storage', { key: 'theme' }));
    expect(onChange).not.toHaveBeenCalled();

    dispatchEvent(new StorageEvent('storage', { key: KEY }));
    expect(onChange).toHaveBeenCalledTimes(1);

    stop();
  });
});
