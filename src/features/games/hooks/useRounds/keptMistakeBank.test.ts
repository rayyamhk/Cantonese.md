import { afterEach, describe, expect, it, vi } from 'vitest';
import { createKeptMistakeBank } from './keptMistakeBank';

const KEY = 'guess-mistakes';
const kept = createKeptMistakeBank(KEY);

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

const blockStorage = (method: 'getItem' | 'setItem') =>
  vi.spyOn(Storage.prototype, method).mockImplementation(() => {
    throw new Error('The storage is blocked');
  });

describe('createKeptMistakeBank', () => {
  it('should be empty before a mistake', () => {
    expect(kept.read()).toEqual(new Map());
  });

  it('should keep each answer that changes the bank', () => {
    kept.record('啞仔食黃蓮', false);
    kept.record('三元宮土地', false);
    kept.record('三元宮土地', true);

    expect(kept.read()).toEqual(
      new Map([
        ['啞仔食黃蓮', 0],
        ['三元宮土地', 1],
      ]),
    );
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual({
      啞仔食黃蓮: 0,
      三元宮土地: 1,
    });
  });

  it('should write nothing for an answer that changes nothing', () => {
    kept.record('啞仔食黃蓮', true);

    expect(localStorage.getItem(KEY)).toBeNull();
  });

  // As React asks of what it reads
  it('should give the same bank until it changes', () => {
    kept.record('a', false);
    const bank = kept.read();

    expect(kept.read()).toBe(bank);
    kept.record('b', false);
    expect(kept.read()).not.toBe(bank);
  });

  it.each([
    '',
    'nonsense',
    'null',
    '3',
    '"a"',
    '["a"]',
    '{"a":3}', // It would have left the bank
    '{"a":-1}',
    '{"a":1.5}',
    '{"a":"1"}',
    '{"a":0,"b":null}',
  ])(
    'should be empty when %o is saved, until the next mistake replaces it',
    (saved) => {
      localStorage.setItem(KEY, saved);
      expect(kept.read()).toEqual(new Map());

      kept.record('c', false);
      expect(kept.read()).toEqual(new Map([['c', 0]]));
    },
  );

  it('should keep a question named after a part of every object', () => {
    kept.record('__proto__', false);

    expect(kept.read()).toEqual(new Map([['__proto__', 0]]));
  });

  it('should be empty when the storage cannot be read', () => {
    kept.record('a', false);
    blockStorage('getItem');

    expect(kept.read()).toEqual(new Map());
  });

  it('should stay as it was when the storage cannot be written', () => {
    blockStorage('setItem');

    kept.record('a', false);

    expect(kept.read()).toEqual(new Map());
  });

  it('should add to what another tab kept', () => {
    kept.record('a', false);
    localStorage.setItem(KEY, '{"a":1,"b":2}');

    kept.record('a', true);

    expect(kept.read()).toEqual(
      new Map([
        ['a', 2],
        ['b', 2],
      ]),
    );
  });

  it('should tell when the bank changes, here or in another tab, until it stops', () => {
    const onChange = vi.fn();
    const stop = kept.subscribe(onChange);

    kept.record('a', false);
    expect(onChange).toHaveBeenCalledTimes(1);

    dispatchEvent(new StorageEvent('storage', { key: KEY }));
    expect(onChange).toHaveBeenCalledTimes(2);

    stop();
    kept.record('b', false);
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('should keep a bank for each game', () => {
    const other = createKeptMistakeBank('jyutping-mistakes');

    kept.record('a', false);

    expect(other.read()).toEqual(new Map());
    expect(localStorage.getItem('jyutping-mistakes')).toBeNull();
  });
});
