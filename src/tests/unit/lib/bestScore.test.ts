import { afterEach, describe, expect, it, vi } from 'vitest';
import { createBestScore } from '@/lib/bestScore';

const KEY = 'guess-best-score';
const {
  read: readBestScore,
  save: saveBestScore,
  subscribe: subscribeToBestScore,
} = createBestScore({ key: KEY, roundLength: 10 });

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

describe('two games', () => {
  const other = createBestScore({ key: 'other-best-score', roundLength: 10 });

  it('should keep a best score for each', () => {
    saveBestScore(4);
    other.save(9);

    expect(readBestScore()).toBe(4);
    expect(other.read()).toBe(9);
    expect(localStorage.getItem(KEY)).toBe('4');
    expect(localStorage.getItem('other-best-score')).toBe('9');
  });

  it('should judge a new best against its own score', () => {
    other.save(9);

    expect(saveBestScore(5)).toBe(true);
  });

  it('should read only scores that its own round can reach', () => {
    const short = createBestScore({ key: 'short-best-score', roundLength: 5 });

    localStorage.setItem('short-best-score', '5');
    expect(short.read()).toBe(5);

    localStorage.setItem('short-best-score', '6');
    expect(short.read()).toBeNull();
  });

  it('should tell only the game that saved a new best', () => {
    const onChange = vi.fn();
    const onOtherChange = vi.fn();
    const stop = subscribeToBestScore(onChange);
    const stopOther = other.subscribe(onOtherChange);

    other.save(9);
    expect(onChange).not.toHaveBeenCalled();
    expect(onOtherChange).toHaveBeenCalledTimes(1);

    dispatchEvent(new StorageEvent('storage', { key: 'other-best-score' }));
    expect(onChange).not.toHaveBeenCalled();
    expect(onOtherChange).toHaveBeenCalledTimes(2);

    stop();
    stopOther();
  });
});
