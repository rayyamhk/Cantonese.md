import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearGame,
  type DailyGameRules,
  getKeys,
  restoreGame,
  saveGame,
} from './dailyGame';

// A game of counting up to the day's target, which is over once it gets there
type Counting = { day: string; count: number; target: number };

const createRules = (
  saves: 'everyMove' | 'onceOver',
): DailyGameRules<Counting, { most: number }, Record<string, number>> => ({
  id: 'counting',
  saves,
  scheduleAddress: '/api/counting-schedule.json',
  prepare: () => ({ most: 9 }),
  open: (schedule, day) =>
    schedule[day] === undefined
      ? undefined
      : { day, count: 0, target: schedule[day] },
  isOver: ({ count, target }) => count >= target,
  serialize: ({ count }) => ({ count }),
  // What is kept no longer fits past the day's target, or past the most
  restore: ({ count }, fresh, { most }) =>
    typeof count === 'number' && count <= fresh.target && count <= most
      ? { ...fresh, count }
      : undefined,
});

const everyMove = createRules('everyMove');
const onceOver = createRules('onceOver');
const prepared = { most: 9 };
const fresh: Counting = { day: '2026-12-11', count: 0, target: 3 };

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('getKeys', () => {
  it.each([
    ['every move', everyMove, 'counting:daily'],
    ['only once it is over', onceOver, 'counting:finished'],
  ])('should keep a game that keeps %s under %s', (_, rules, key) => {
    expect(getKeys(rules)).toEqual({
      game: key,
      instructionsSeen: 'counting:instructions-seen',
    });
  });
});

describe('saveGame and restoreGame', () => {
  it('should keep every move of a game that says so, with its day first', () => {
    saveGame(everyMove, { ...fresh, count: 1 });

    expect(localStorage.getItem('counting:daily')).toBe(
      '{"day":"2026-12-11","count":1}',
    );
    expect(restoreGame(everyMove, fresh, prepared)).toEqual({
      ...fresh,
      count: 1,
    });
  });

  it('should keep only a game that is over where it says so', () => {
    saveGame(onceOver, { ...fresh, count: 1 });
    expect(localStorage).toHaveLength(0);
    expect(restoreGame(onceOver, fresh, prepared)).toBeUndefined();

    saveGame(onceOver, { ...fresh, count: 3 });
    expect(restoreGame(onceOver, fresh, prepared)).toEqual({
      ...fresh,
      count: 3,
    });
  });

  it('should keep only the last, and only for its own day', () => {
    saveGame(everyMove, { ...fresh, count: 1 });
    expect(
      restoreGame(everyMove, { ...fresh, day: '2026-12-12' }, prepared),
    ).toBeUndefined();

    saveGame(everyMove, { ...fresh, day: '2026-12-12', count: 2 });
    expect(restoreGame(everyMove, fresh, prepared)).toBeUndefined();
    expect(localStorage).toHaveLength(1);
  });

  // As a tab left open on the day before goes on after midnight, while
  // another has played the new day
  it.each([
    ['every move', everyMove, { ...fresh, count: 2 }],
    ['only once it is over', onceOver, { ...fresh, count: 3 }],
  ])('should never write over a later day, keeping %s', (_, rules, earlier) => {
    const later = { day: '2026-12-12', count: 3, target: 3 };
    saveGame(rules, later);

    saveGame(rules, earlier);

    expect(restoreGame(rules, { ...later, count: 0 }, prepared)).toEqual(later);
  });

  // So that a change to what is kept needs nothing carried over
  it.each([
    ['not JSON', '2026-12-11', 9],
    ['nothing', 'null', 9],
    ['not an object', '3', 9],
    ['without a day', '{"count":1}', 9],
    ["what the game can't read", '{"day":"2026-12-11","count":"1"}', 9],
    ['what no longer fits the day', '{"day":"2026-12-11","count":4}', 9],
    ['what no longer fits the data', '{"day":"2026-12-11","count":2}', 1],
  ])('should restore none where what is kept is %s', (_, kept, most) => {
    localStorage.setItem('counting:daily', kept);

    expect(restoreGame(everyMove, fresh, { most })).toBeUndefined();
  });

  it('should clear the game so that the day starts over', () => {
    saveGame(everyMove, { ...fresh, count: 1 });

    clearGame(everyMove);

    expect(localStorage.getItem('counting:daily')).toBeNull();
    expect(restoreGame(everyMove, fresh, prepared)).toBeUndefined();
  });

  it('should keep and restore none where storage is blocked', () => {
    for (const method of ['getItem', 'setItem'] as const) {
      vi.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw new Error('Blocked');
      });
    }

    expect(() => saveGame(everyMove, { ...fresh, count: 1 })).not.toThrow();
    expect(restoreGame(everyMove, fresh, prepared)).toBeUndefined();
  });
});
