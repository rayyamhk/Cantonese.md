import { describe, expect, it } from 'vitest';
import type { Ladder } from './jyutpingLadder';
import { countLadder, NO_RECORDS } from './ladderRecords';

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

describe('countLadder', () => {
  it('should count none before a ladder is done', () => {
    expect(NO_RECORDS).toEqual({ done: 0, fewest: 0 });
  });

  it('should count a ladder done in par steps without 提示 twice', () => {
    expect(countLadder(NO_RECORDS, createLadder())).toEqual({
      done: 1,
      fewest: 1,
    });
  });

  it('should count a ladder done in more steps once', () => {
    const [first, second, last] = createLadder().steps;

    expect(
      countLadder(
        { done: 7, fewest: 2 },
        createLadder({ steps: [first!, second!, first!, second!, last!] }),
      ),
    ).toEqual({ done: 8, fewest: 2 });
  });

  it('should count a ladder done in par steps with 提示 once', () => {
    expect(
      countLadder(NO_RECORDS, createLadder({ hasUsedHint: true })),
    ).toEqual({ done: 1, fewest: 0 });
  });

  it.each(['climbing', 'givenUp'] as const)(
    'should not count a ladder %s',
    (state) => {
      const records = { done: 7, fewest: 2 };

      expect(countLadder(records, createLadder({ state }))).toBe(records);
    },
  );
});
