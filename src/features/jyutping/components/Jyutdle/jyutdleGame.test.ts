import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearGame,
  restoreGame,
  saveGame,
} from '@/features/jyutping/lib/dailyGame';
import {
  buildJyutdleDictionary,
  createJyutdle,
  type JyutdleState,
  submitGuess,
} from '@/features/jyutping/lib/jyutdle';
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

  // As a reader's browser kept it before the daily game module
  it.each([
    [
      'before the assisted field',
      '{"day":"2026-12-14","target":"餐 caan1","guesses":["saan1"]}',
      false,
    ],
    [
      'assisted',
      '{"day":"2026-12-14","target":"餐 caan1","guesses":["saan1"],"assisted":true}',
      true,
    ],
  ])(
    'should come back from what the browser already keeps, %s',
    (_, kept, assisted) => {
      localStorage.setItem(key, kept);

      const restored = getSaved('2026-12-14');
      expect(restored?.guesses.map((g) => g.syllable)).toEqual(['saan1']);
      expect(Boolean(restored?.assisted)).toBe(assisted);
    },
  );

  it('should keep it as it was kept before the daily game module', () => {
    const plain = submitGuess(createJyutdle(target), 'saan1', dict);
    const assisted = submitGuess(createJyutdle(target), 'saan1', dict, {
      assisted: true,
    });

    save('2026-12-14', plain.state);
    expect(localStorage.getItem(key)).toBe(
      '{"day":"2026-12-14","target":"餐 caan1","guesses":["saan1"]}',
    );

    save('2026-12-14', assisted.state);
    expect(localStorage.getItem(key)).toBe(
      '{"day":"2026-12-14","target":"餐 caan1","guesses":["saan1"],"assisted":true}',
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
      'with an assisted mark that is not true or false',
      '{"day":"2026-12-14","target":"餐 caan1","guesses":[],"assisted":1}',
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

  it('should save and restore an assisted board for the same day', () => {
    const step1 = submitGuess(createJyutdle(target), 'saan1', dict, {
      assisted: true,
    });
    save('2026-12-14', step1.state);

    const restored = getSaved('2026-12-14');
    expect(restored?.guesses.map((g) => g.syllable)).toEqual(['saan1']);
    expect(restored?.assisted).toBe(true);
  });

  it('should not carry an assisted mark over to another day', () => {
    const step1 = submitGuess(createJyutdle(target), 'saan1', dict, {
      assisted: true,
    });
    save('2026-12-13', step1.state);

    expect(getSaved('2026-12-14')).toBeUndefined();
  });
});
