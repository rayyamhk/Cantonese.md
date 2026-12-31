import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearGame,
  isKeptAlike,
  restoreGame,
  saveGame,
} from '@/features/games/lib/dailyGame';
import { tallyMove } from '@/features/games/lib/dailyGameTally';
import {
  buildJyutdleDictionary,
  createJyutdle,
  type JyutdleState,
  submitGuess,
} from '@/features/jyutdle/lib/jyutdle';
import type { JyutdleAction } from '@/features/jyutdle/lib/jyutdlePlay';
import { mockLiveSite } from '@/testing/mocks/liveSite';
import { jyutdleGame } from './jyutdleGame';

const key = 'jyutdle:daily';

const dict = buildJyutdleDictionary({
  caan1: { shown: '餐', characters: '餐' },
  saan1: { shown: '山', characters: '山' },
  zou2: { shown: '早', characters: '早' },
});
const target = { character: '餐', syllable: 'caan1' };

// As the daily game module keeps and reads back the day's Jyutdle
const save = (day: string, state: JyutdleState) =>
  saveGame(jyutdleGame, { day, state });
const getSaved = (day: string, fresh = target) =>
  restoreGame(jyutdleGame, { day, state: createJyutdle(fresh) }, dict)?.state;

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("the day's Jyutdle as kept", () => {
  it('should restore in-progress and finished guesses for the same day and target', () => {
    const step1 = submitGuess(createJyutdle(target), 'saan1', dict);
    save('2026-12-14', step1.state);

    const restored = getSaved('2026-12-14');
    expect(restored?.guesses.map((g) => g.syllable)).toEqual(['saan1']);
    expect(restored?.status).toBe('playing');

    const step2 = submitGuess(step1.state, 'caan1', dict);
    save('2026-12-14', step2.state);
    expect(getSaved('2026-12-14')?.status).toBe('won');
  });

  // As a reader's browser kept it before the daily game module, and while a
  // guess made on the assist keyboard still marked the day
  it.each([
    [
      'without an assisted mark',
      '{"day":"2026-12-14","target":"餐 caan1","guesses":["saan1"]}',
    ],
    [
      'with an assisted mark',
      '{"day":"2026-12-14","target":"餐 caan1","guesses":["saan1"],"assisted":true}',
    ],
  ])('should come back from what the browser already keeps, %s', (_, kept) => {
    localStorage.setItem(key, kept);

    const restored = getSaved('2026-12-14');
    expect(restored?.guesses.map((g) => g.syllable)).toEqual(['saan1']);
  });

  it('should keep it as it was kept before the daily game module', () => {
    const plain = submitGuess(createJyutdle(target), 'saan1', dict);

    save('2026-12-14', plain.state);
    expect(localStorage.getItem(key)).toBe(
      '{"day":"2026-12-14","target":"餐 caan1","guesses":["saan1"]}',
    );
  });

  it('should ignore saved state from another day, replaced target, or corrupt JSON', () => {
    const step1 = submitGuess(createJyutdle(target), 'saan1', dict);
    save('2026-12-13', step1.state);

    expect(getSaved('2026-12-14')).toBeUndefined();
    expect(
      getSaved('2026-12-13', { character: '早', syllable: 'zou2' }),
    ).toBeUndefined();

    localStorage.setItem(key, '{not-json');
    expect(getSaved('2026-12-14')).toBeUndefined();
  });

  // As after pnpm update:readings drops a syllable the reader had guessed
  it('should play again a guess the dictionary no longer has, as it was taken when made', () => {
    localStorage.setItem(
      key,
      '{"day":"2026-12-14","target":"餐 caan1","guesses":["saan1","caan1"]}',
    );
    const without = buildJyutdleDictionary({
      caan1: { shown: '餐', characters: '餐' },
    });

    const restored = restoreGame(
      jyutdleGame,
      { day: '2026-12-14', state: createJyutdle(target) },
      without,
    )?.state;

    expect(restored?.guesses.map((g) => g.syllable)).toEqual([
      'saan1',
      'caan1',
    ]);
    expect(restored?.status).toBe('won');
  });

  // So that a change to what is kept needs nothing carried over: the day's
  // Jyutdle starts over
  it.each([
    ['without a target', '{"day":"2026-12-14","guesses":[]}'],
    ['without guesses', '{"day":"2026-12-14","target":"餐 caan1"}'],
    [
      'with guesses that are not text',
      '{"day":"2026-12-14","target":"餐 caan1","guesses":[1]}',
    ],
    [
      'with a guess the rules refuse',
      '{"day":"2026-12-14","target":"餐 caan1","guesses":["xyz1"]}',
    ],
  ])('should be none where what is kept is %s', (_, kept) => {
    localStorage.setItem(key, kept);

    expect(getSaved('2026-12-14')).toBeUndefined();
  });

  it('should clear the saved board', () => {
    const step1 = submitGuess(createJyutdle(target), 'saan1', dict);
    save('2026-12-14', step1.state);

    clearGame(jyutdleGame);

    expect(getSaved('2026-12-14')).toBeUndefined();
    expect(localStorage.getItem(key)).toBeNull();
  });
});

// Each letter or tone of a text as its own key
const keys = (text: string): JyutdleAction[] =>
  [...text].map((key) => ({ type: 'key', key }));
const submit: JyutdleAction = { type: 'submit' };

// The daily game module keeps a game as a move changes what serialize gives
describe("the day's Jyutdle as played", () => {
  // Plays every action in turn, and returns those that changed what is kept,
  // by where they come in the actions
  const getKeptAt = (actions: JyutdleAction[]) => {
    let board = jyutdleGame.startBoard({
      day: '2026-12-14',
      state: createJyutdle(target),
    });
    return actions.flatMap((action, index) => {
      const before = jyutdleGame.gameOf(board);
      board = jyutdleGame.play(board, action, {
        prepared: dict,
        time: 0,
      }).board;
      const after = jyutdleGame.gameOf(board);
      return isKeptAlike(jyutdleGame, before, after) ? [] : [index];
    });
  };

  it('should change what is kept with each guess taken, the winning one included', () => {
    const actions = [...keys('saan1'), submit, ...keys('caan1'), submit];

    expect(getKeptAt(actions)).toEqual([5, 11]);
  });

  it('should change nothing kept by typing, the starter or a refusal', () => {
    const actions: JyutdleAction[] = [
      { type: 'starter' },
      { type: 'backspace', count: 5 },
      { type: 'key', key: 's' },
      { type: 'piece', piece: 'aa' },
      { type: 'backspace' },
      { type: 'key', key: 'x' },
      submit,
      { type: 'ime' },
    ];

    expect(getKeptAt(actions)).toEqual([]);
  });
});

describe("the day's Jyutdle as logged", () => {
  // No guess is taken twice, so losing takes six
  const wrong = ['saan1', 'saan2', 'saan3', 'saan4', 'saan5', 'saan6'];
  const prepared = buildJyutdleDictionary(
    Object.fromEntries(
      ['caan1', ...wrong].map((syllable) => [
        syllable,
        { shown: '山', characters: '山' },
      ]),
    ),
  );

  // Plays every action in turn, and returns what is logged on cantonese.md
  const getTallied = (actions: JyutdleAction[]) => {
    const tallied = mockLiveSite();
    let board = jyutdleGame.startBoard({
      day: '2026-12-14',
      state: createJyutdle(target),
    });
    for (const action of actions) {
      const before = jyutdleGame.gameOf(board);
      board = jyutdleGame.play(board, action, { prepared, time: 0 }).board;
      tallyMove(jyutdleGame, before, jyutdleGame.gameOf(board));
    }
    return tallied;
  };
  const guess = (syllable: string) => [...keys(syllable), submit];

  const started = {
    event: 'jyutdle-started',
    fields: { day: '2026-12-14', question: '餐 caan1', reader: 'new' },
  };
  const ended = (guesses: number, result: string) => ({
    event: 'jyutdle-ended',
    fields: { day: '2026-12-14', question: '餐 caan1', guesses, result },
  });

  it('should log a start and a solved end, both with the first guess if it is right', () => {
    expect(getTallied(guess('caan1'))).toEqual([started, ended(1, 'solved')]);
  });

  it('should log a failed end after six wrong guesses', () => {
    expect(getTallied(wrong.flatMap(guess))).toEqual([
      started,
      ended(6, 'failed'),
    ]);
  });

  it('should log nothing of typing, the starter or a refused guess', () => {
    const actions: JyutdleAction[] = [
      { type: 'starter' },
      { type: 'backspace', count: 5 },
      submit,
      ...guess('caan2'),
      { type: 'ime' },
    ];

    expect(getTallied(actions)).toEqual([]);
  });
});
