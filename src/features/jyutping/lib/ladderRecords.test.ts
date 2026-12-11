import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Ladder } from './jyutpingLadder';
import { readRecords, recordLadder, subscribeToRecords } from './ladderRecords';

const KEY = 'jyutping-ladder-records';

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

const blockStorage = (method: 'getItem' | 'setItem') =>
  vi.spyOn(Storage.prototype, method).mockImplementation(() => {
    throw new Error('The storage is blocked');
  });

const change = { part: 'tone', from: '1', to: '2' } as const;
// 貓 maau1 to 狗 gau2 in 3 steps, done unless told otherwise
const createLadder = (overrides: Partial<Ladder> = {}): Ladder => ({
  start: { character: '貓', syllable: 'maau1' },
  target: { character: '狗', syllable: 'gau2' },
  par: 3,
  steps: [
    { character: '交', syllable: 'gaau1', change },
    { character: '搞', syllable: 'gaau2', change },
    { character: '狗', syllable: 'gau2', change },
  ],
  hint: null,
  hasUsedHint: false,
  state: 'done',
  ...overrides,
});

describe('readRecords', () => {
  it('should count none before a ladder is done', () => {
    expect(readRecords()).toEqual({ done: 0, fewest: 0 });
  });

  it('should read the saved counts', () => {
    localStorage.setItem(KEY, '{"done":7,"fewest":2}');

    expect(readRecords()).toEqual({ done: 7, fewest: 2 });
  });

  it.each([
    '',
    'nonsense',
    '7',
    'null',
    '[]',
    '{"done":7}',
    '{"done":"7","fewest":2}',
    '{"done":7,"fewest":-1}',
    '{"done":7.5,"fewest":2}',
    // More in par steps than done
    '{"done":2,"fewest":3}',
  ])('should count none when %o is saved', (saved) => {
    localStorage.setItem(KEY, saved);

    expect(readRecords()).toEqual({ done: 0, fewest: 0 });
  });

  it('should count none when the storage is blocked', () => {
    localStorage.setItem(KEY, '{"done":7,"fewest":2}');
    blockStorage('getItem');

    expect(readRecords()).toEqual({ done: 0, fewest: 0 });
  });
});

describe('recordLadder', () => {
  it('should count a ladder done in par steps without 提示 twice', () => {
    recordLadder(createLadder());

    expect(readRecords()).toEqual({ done: 1, fewest: 1 });
  });

  it('should count a ladder done in more steps once', () => {
    localStorage.setItem(KEY, '{"done":7,"fewest":2}');
    const [first, second, last] = createLadder().steps;

    recordLadder(
      createLadder({ steps: [first!, second!, first!, second!, last!] }),
    );

    expect(readRecords()).toEqual({ done: 8, fewest: 2 });
  });

  it('should count a ladder done in par steps with 提示 once', () => {
    recordLadder(createLadder({ hasUsedHint: true }));

    expect(readRecords()).toEqual({ done: 1, fewest: 0 });
  });

  it.each(['climbing', 'givenUp'] as const)(
    'should not count a ladder %s',
    (state) => {
      recordLadder(createLadder({ state }));

      expect(readRecords()).toEqual({ done: 0, fewest: 0 });
    },
  );

  it('should start again from none over counts it cannot read', () => {
    localStorage.setItem(KEY, 'nonsense');

    recordLadder(createLadder());

    expect(readRecords()).toEqual({ done: 1, fewest: 1 });
  });

  it('should do nothing when the storage is blocked', () => {
    blockStorage('setItem');

    expect(() => recordLadder(createLadder())).not.toThrow();
    expect(readRecords()).toEqual({ done: 0, fewest: 0 });
  });
});

describe('subscribeToRecords', () => {
  it('should tell of a ladder recorded here', () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeToRecords(onChange);

    recordLadder(createLadder());
    unsubscribe();
    recordLadder(createLadder());

    expect(onChange).toHaveBeenCalledOnce();
  });

  it('should tell of the records saved in another tab, and nothing else', () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeToRecords(onChange);

    dispatchEvent(new StorageEvent('storage', { key: 'other' }));
    dispatchEvent(new StorageEvent('storage', { key: KEY }));
    unsubscribe();

    expect(onChange).toHaveBeenCalledOnce();
  });
});
