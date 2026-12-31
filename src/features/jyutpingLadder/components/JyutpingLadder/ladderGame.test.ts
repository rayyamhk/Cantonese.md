import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearGame,
  restoreGame,
  saveGame,
} from '@/features/games/lib/dailyGame';
import { tallyMove } from '@/features/games/lib/dailyGameTally';
import {
  createLadder,
  giveUp,
  type Ladder,
  takeStep,
} from '@/features/jyutpingLadder/lib/jyutpingLadder';
import type { ClimbAction } from '@/features/jyutpingLadder/lib/ladderClimb';
import { createLadderMap } from '@/features/jyutpingLadder/lib/ladderMap';
import type { FinishedClimb } from '@/features/jyutpingLadder/lib/ladderSchedule';
import { mockLiveSite } from '@/testing/mocks/liveSite';
import { createTestLookup } from '@/testing/mocks/syllableLookup';
import { ladderGame } from './ladderGame';

const key = 'jyutping-ladder:finished';

const map = createLadderMap(
  createTestLookup(
    { 貓: ['maau1'], 交: ['gaau1'], 搞: ['gaau2'], 狗: ['gau2'], 天: ['tin1'] },
    { maau1: '貓', gaau1: '交', gaau2: '搞', gau2: '狗', tin1: '天' },
  ),
);
const ladder = createLadder(
  map,
  { character: '貓', syllable: 'maau1' },
  { character: '狗', syllable: 'gau2' },
)!;

const dictionary = createTestLookup({});

// As the daily game module keeps and reads back the ladder
const saveFinished = (climb: FinishedClimb) => saveGame(ladderGame, climb);
const getFinished = (fresh: { day: string; ladder: Ladder }) =>
  restoreGame(ladderGame, fresh, { map, dictionary });
const clearFinished = () => clearGame(ladderGame);

const climb = (from: Ladder, character: string, syllable: string) =>
  takeStep(from, { character, syllable });
const oneStep = climb(ladder, '交', 'gaau1');
const done = climb(oneStep, '搞', 'gaau2');

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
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

  // As a reader's browser kept it before the daily game module
  it('should come back from what the browser already keeps', () => {
    localStorage.setItem(
      key,
      '{"day":"2026-12-11","steps":["交 gaau1","搞 gaau2","狗 gau2"],"time":83000,"hints":1}',
    );

    expect(getFinished({ day: '2026-12-11', ladder })).toEqual({
      day: '2026-12-11',
      ladder: { ...done, hintCount: 1 },
      time: 83_000,
    });
  });

  // As after pnpm update:readings drops a reading the reader had climbed by:
  // each step is climbed again by its syllable alone
  it('should come back with a step whose reading the data no longer has', () => {
    saveFinished({ day: '2026-12-11', ladder: done, time: 83_000 });
    const without = createTestLookup(
      { 貓: ['maau1'], 狗: ['gau2'] },
      { maau1: '貓', gau2: '狗' },
    );

    expect(
      restoreGame(
        ladderGame,
        { day: '2026-12-11', ladder },
        { map: createLadderMap(without), dictionary: without },
      ),
    ).toEqual({ day: '2026-12-11', ladder: done, time: 83_000 });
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

describe("the day's ladder as logged", () => {
  const typeable = createTestLookup({
    貓: ['maau1'],
    交: ['gaau1', 'haau1'], // Two readings fit, so it asks for one
    膠: ['gaau1'],
    搞: ['gaau2'],
    天: ['tin1'],
  });

  // Plays every action in turn, and returns what is logged on cantonese.md
  const getTallied = (actions: ClimbAction[]) => {
    const tallied = mockLiveSite();
    let board = ladderGame.startBoard({ day: '2026-12-11', ladder });
    for (const action of actions) {
      const before = ladderGame.gameOf(board);
      board = ladderGame.play(board, action, {
        prepared: { map, dictionary: typeable },
        time: 83_000,
      }).board;
      tallyMove(ladderGame, before, ladderGame.gameOf(board));
    }
    return tallied;
  };
  const type = (text: string): ClimbAction => ({ type: 'type', text });
  const add = (text: string): ClimbAction[] => [type(text), { type: 'add' }];
  const hint: ClimbAction = { type: 'hint' };
  const showAnswer: ClimbAction = { type: 'giveUp' };

  const question = '貓 maau1 → 狗 gau2';
  const started = {
    event: 'ladder-started',
    fields: { day: '2026-12-11', question, par: 3, reader: 'new' },
  };
  const ended = (steps: number, result: string) => ({
    event: 'ladder-ended',
    fields: { day: '2026-12-11', question, par: 3, steps, result },
  });

  it('should log a start at the first step, and no second one after going back to the start', () => {
    expect(getTallied(add('膠'))).toEqual([started]);

    localStorage.clear();
    expect(getTallied([...add('膠'), { type: 'undo' }, ...add('膠')])).toEqual([
      started,
    ]);
  });

  it('should log a start at 提示', () => {
    expect(getTallied([hint, hint])).toEqual([started]);
  });

  it('should log a solved end in as many steps as par, with the target counted', () => {
    expect(getTallied([...add('膠'), ...add('搞')])).toEqual([
      started,
      ended(3, 'solved'),
    ]);
  });

  it('should log a failed end at 睇答案, with the steps so far but none taken back', () => {
    expect(
      getTallied([
        ...add('膠'),
        ...add('貓'),
        { type: 'undo' },
        showAnswer,
        showAnswer,
      ]),
    ).toEqual([started, ended(1, 'failed')]);
  });

  it('should log both a start and an end where 睇答案 is the first move', () => {
    expect(getTallied([showAnswer])).toEqual([started, ended(0, 'failed')]);
  });

  it('should log nothing of typing, a refused character or a choice of readings', () => {
    expect(
      getTallied([
        type('gaau'),
        ...add('天'),
        ...add('gaau1'),
        ...add('交'),
        { type: 'undo' },
      ]),
    ).toEqual([]);
  });
});
