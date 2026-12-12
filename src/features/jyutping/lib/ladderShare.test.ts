import { describe, expect, it } from 'vitest';
import type { Ladder, LadderResult, Step } from './jyutpingLadder';
import { getShareText } from './ladderShare';

const 交: Step = {
  character: '交',
  syllable: 'gaau1',
  change: { part: 'initial', from: 'm', to: 'g' },
};
const 搞: Step = {
  character: '搞',
  syllable: 'gaau2',
  change: { part: 'tone', from: '1', to: '2' },
};
// The target, as the step the game adds last
const 狗: Step = {
  character: '狗',
  syllable: 'gau2',
  change: { part: 'final', from: 'aau', to: 'au' },
};
const ladder: Ladder = {
  start: { character: '貓', syllable: 'maau1' },
  target: { character: '狗', syllable: 'gau2' },
  par: 3,
  steps: [交, 搞, 狗],
  paths: [],
  hint: null,
  hintCount: 2,
  state: 'done',
};
const result: LadderResult = {
  stepCount: 3,
  par: 3,
  isFewest: true,
  route: [],
};
const share = (
  changes: Partial<Ladder> = {},
  changedResult: Partial<LadderResult> = {},
) =>
  getShareText(
    { day: '2026-12-12', ladder: { ...ladder, ...changes }, time: 83_000 },
    { ...result, ...changedResult },
  );

describe('getShareText', () => {
  it('should share a ladder done in more steps than par', () => {
    expect(
      share({ steps: [交, 搞, 交, 搞, 狗] }, { stepCount: 5, isFewest: false }),
    ).toBe(
      [
        '粵拼Ladder | Cantonese.md',
        '第 346 題・2026年12月12日',
        '貓 → 狗',
        '🟦🟨🟦🟨🟩',
        '行咗 5 步（最少 3 步）・⏱️ 1:23・💡 2 次提示',
        '你又要行幾多步？',
        'https://cantonese.md/jyutping/ladder',
      ].join('\n'),
    );
  });

  it('should say so where it took the fewest steps, and no hint', () => {
    expect(share({ hintCount: 0 }).split('\n')[4]).toBe(
      '行咗 3 步（最少步數）・⏱️ 1:23・💡 冇用提示',
    );
  });

  it('should share a ladder given up, without its time', () => {
    expect(share({ state: 'givenUp', steps: [交, 搞] })).toBe(
      [
        '粵拼Ladder | Cantonese.md',
        '第 346 題・2026年12月12日',
        '貓 → 狗',
        '🟦🟨',
        '🏳️ 睇咗答案・💡 2 次提示',
        '你又行唔行到？',
        'https://cantonese.md/jyutping/ladder',
      ].join('\n'),
    );
  });

  it('should leave out the squares of a ladder given up without a step', () => {
    expect(
      share({ state: 'givenUp', steps: [] }).split('\n').slice(2, 4),
    ).toEqual(['貓 → 狗', '🏳️ 睇咗答案・💡 2 次提示']);
  });

  // Everyone has the same ladder that day
  it('should give away no character of a step, nor a syllable', () => {
    expect(share()).not.toMatch(/[交搞]|[a-z]+[1-6]/);
  });
});
