import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockLiveSite } from '@/testing/mocks/liveSite';
import { type DailyGameTally, tallyMove } from './dailyGameTally';

// A game over at three guesses. What is typed is never kept.
type Guessing = { day: string; guesses: number; typed: string };

const guessing = {
  isOver: ({ guesses }: Guessing) => guesses >= 3,
  serialize: ({ guesses }: Guessing) => ({ guesses }),
  tally: {
    started: ({ day }) => ({
      event: 'jyutdle-started',
      fields: { day, question: '嘅 ge3' },
    }),
    ended: ({ day, guesses }) => ({
      event: 'jyutdle-ended',
      fields: { day, question: '嘅 ge3', guesses, result: 'failed' },
    }),
  } satisfies DailyGameTally<Guessing>,
};

const today = '2027-01-04';
const tomorrow = '2027-01-05';

const after = (guesses: number, day = today): Guessing => ({
  day,
  guesses,
  typed: '',
});

const started = (day = today, reader = 'new') => ({
  event: 'jyutdle-started',
  fields: { day, question: '嘅 ge3', reader },
});
const ended = (day = today) => ({
  event: 'jyutdle-ended',
  fields: { day, question: '嘅 ge3', guesses: 3, result: 'failed' },
});

let tallied: unknown[];

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse('2027-01-04T23:00:00+08:00') });
  tallied = mockLiveSite();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('tallyMove', () => {
  it('should log a start at the first move that is kept, and an end at the last', () => {
    tallyMove(guessing, after(0), after(1));
    expect(tallied).toEqual([started()]);

    tallyMove(guessing, after(1), after(2));
    expect(tallied).toEqual([started()]);

    tallyMove(guessing, after(2), after(3));
    expect(tallied).toEqual([started(), ended()]);
  });

  it('should log both at a first move that ends the game', () => {
    tallyMove(guessing, after(0), after(3));

    expect(tallied).toEqual([started(), ended()]);
  });

  it('should log nothing of a move that changes nothing kept', () => {
    tallyMove(guessing, after(0), after(0));
    tallyMove(guessing, after(0), { ...after(0), typed: 'ge' });
    tallyMove(guessing, after(3), after(3));

    expect(tallied).toEqual([]);
  });

  it('should log no second end of a game that was over', () => {
    tallyMove(guessing, after(3), after(4));

    expect(tallied).not.toContainEqual(
      expect.objectContaining({ event: 'jyutdle-ended' }),
    );
  });

  it("should log the game's own day past midnight, and tell a reader who returns", () => {
    vi.setSystemTime('2027-01-05T00:10:00+08:00');

    tallyMove(guessing, after(0), after(3));
    tallyMove(guessing, after(0, tomorrow), after(1, tomorrow));

    expect(tallied).toEqual([
      started(),
      ended(),
      started(tomorrow, 'returning'),
    ]);
  });

  it("should log no start of yesterday's game after today's was started", () => {
    tallyMove(guessing, after(0, tomorrow), after(1, tomorrow));
    tallyMove(guessing, after(0), after(1));

    expect(tallied).toEqual([started(tomorrow)]);
  });

  it('should log nothing of a game that does not say what to log', () => {
    tallyMove({ ...guessing, tally: undefined }, after(0), after(3));

    expect(tallied).toEqual([]);
  });
});
