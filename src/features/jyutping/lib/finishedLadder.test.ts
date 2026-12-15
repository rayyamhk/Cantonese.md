import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearFinished, getFinished, saveFinished } from './finishedLadder';
import { createLadder, giveUp, type Ladder, takeStep } from './jyutpingLadder';
import { createLadderMap } from './ladderMap';

const key = 'jyutping-ladder:finished';

const map = createLadderMap(
  { 貓: ['maau1'], 交: ['gaau1'], 搞: ['gaau2'], 狗: ['gau2'], 天: ['tin1'] },
  { maau1: '貓', gaau1: '交', gaau2: '搞', gau2: '狗', tin1: '天' },
);
const ladder = createLadder(
  map,
  { character: '貓', syllable: 'maau1' },
  { character: '狗', syllable: 'gau2' },
)!;

const climb = (from: Ladder, character: string, syllable: string) =>
  takeStep(from, { character, syllable });
const oneStep = climb(ladder, '交', 'gaau1');
const done = climb(oneStep, '搞', 'gaau2');

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('the ladder finished last', () => {
  it.each([
    ['done', done],
    ['done with hints', { ...done, hintCount: 2 }],
    ['given up', giveUp(oneStep)],
    ['given up without a step', giveUp(ladder)],
  ])('should come back as it ended once %s', (_, over) => {
    saveFinished({ day: '2026-12-11', ladder: over, time: 83_000 });

    expect(getFinished({ day: '2026-12-11', ladder })).toEqual({
      day: '2026-12-11',
      ladder: over,
      time: 83_000,
    });
  });

  it('should be only the last, and only for its own day', () => {
    expect(getFinished({ day: '2026-12-11', ladder })).toBeUndefined();

    saveFinished({ day: '2026-12-11', ladder: done, time: 83_000 });
    expect(getFinished({ day: '2026-12-12', ladder })).toBeUndefined();

    saveFinished({ day: '2026-12-12', ladder: done, time: 83_000 });
    expect(getFinished({ day: '2026-12-11', ladder })).toBeUndefined();
    expect(localStorage).toHaveLength(1);
  });

  // So that a change to what is kept needs nothing carried over: the day's
  // ladder starts over
  it.each([
    ['not JSON', '2026-12-11'],
    ['nothing', 'null'],
    ['without steps', '{"day":"2026-12-11","time":1,"hints":0}'],
    ['without a time', '{"day":"2026-12-11","steps":[],"hints":0}'],
    ['without the hints', '{"day":"2026-12-11","steps":[],"time":1}'],
    [
      'with steps that are not text',
      '{"day":"2026-12-11","steps":[1],"time":1,"hints":0}',
    ],
    // As after the day's ladder was replaced
    [
      'with steps that do not fit the ladder',
      '{"day":"2026-12-11","steps":["天 tin1"],"time":1,"hints":0}',
    ],
  ])('should be none where what is kept is %s', (_, kept) => {
    localStorage.setItem(key, kept);

    expect(getFinished({ day: '2026-12-11', ladder })).toBeUndefined();
  });

  it('should clear the finished ladder so the day starts over', () => {
    saveFinished({ day: '2026-12-11', ladder: done, time: 83_000 });

    clearFinished();

    expect(getFinished({ day: '2026-12-11', ladder })).toBeUndefined();
    expect(localStorage.getItem(key)).toBeNull();
  });

  it('should be none where storage is blocked', () => {
    for (const method of ['getItem', 'setItem'] as const) {
      vi.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw new Error('Blocked');
      });
    }

    expect(() =>
      saveFinished({ day: '2026-12-11', ladder: done, time: 83_000 }),
    ).not.toThrow();
    expect(getFinished({ day: '2026-12-11', ladder })).toBeUndefined();
  });
});
