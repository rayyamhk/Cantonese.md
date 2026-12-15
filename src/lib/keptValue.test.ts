import { afterEach, describe, expect, it, vi } from 'vitest';
import { createKeptValue } from './keptValue';

const KEY = 'test-value';
const kept = createKeptValue(KEY);

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

const blockStorage = (method: 'getItem' | 'setItem' | 'removeItem') =>
  vi.spyOn(Storage.prototype, method).mockImplementation(() => {
    throw new Error('The storage is blocked');
  });

describe('createKeptValue', () => {
  it('should have none before one is written', () => {
    expect(kept.read()).toBeNull();
    expect(kept.read('fallback')).toBeNull();
  });

  it('should keep what is written, under its key', () => {
    expect(kept.write('7')).toBe(true);

    expect(kept.read()).toBe('7');
    expect(localStorage.getItem(KEY)).toBe('7');
  });

  it('should return none or the given fallback when the storage cannot be read', () => {
    localStorage.setItem(KEY, '7');
    blockStorage('getItem');

    expect(kept.read()).toBeNull();
    expect(kept.read('blocked')).toBe('blocked');
  });

  it('should say when the storage cannot be written, and tell no one', () => {
    const onChange = vi.fn();
    const stop = kept.subscribe(onChange);
    blockStorage('setItem');

    expect(kept.write('7')).toBe(false);
    expect(onChange).not.toHaveBeenCalled();

    stop();
  });

  it('should tell when this page or another tab writes it, until it stops', () => {
    const onChange = vi.fn();
    const stop = kept.subscribe(onChange);

    kept.write('7');
    expect(onChange).toHaveBeenCalledTimes(1);

    dispatchEvent(new StorageEvent('storage', { key: KEY }));
    expect(onChange).toHaveBeenCalledTimes(2);

    stop();
    kept.write('8');
    dispatchEvent(new StorageEvent('storage', { key: KEY }));
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('should remove what is kept and notify subscribers, unless storage is blocked', () => {
    const onChange = vi.fn();
    const stop = kept.subscribe(onChange);

    kept.write('7');
    expect(kept.remove()).toBe(true);
    expect(kept.read()).toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(onChange).toHaveBeenCalledTimes(2);

    blockStorage('removeItem');
    expect(kept.remove()).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(2);

    stop();
  });

  it('should not tell of another value', () => {
    const onChange = vi.fn();
    const stop = kept.subscribe(onChange);

    createKeptValue('other-value').write('7');
    dispatchEvent(new StorageEvent('storage', { key: 'other-value' }));
    expect(onChange).not.toHaveBeenCalled();

    stop();
  });
});
