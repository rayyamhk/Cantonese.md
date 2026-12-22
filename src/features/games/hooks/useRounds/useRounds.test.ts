import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createRounds,
  ROUND_LENGTH,
  type Round,
} from '@/features/games/lib/round';
import { act, renderHook, waitFor } from '@/testing/test-utils';
import { useRounds } from './useRounds';

// A made-up game: each item is its own question, answered right or wrong with
// nothing else to keep
type GameRound = Round<string, null, null>;

const rounds = createRounds<string, string, null, null>({
  toQuestion: (item) => item,
  startAsking: () => null,
});

const KEY = 'test-rounds-best-score';
const BANK_KEY = 'test-rounds-mistakes';

// Each item is known by itself
const mistakeBank = {
  key: BANK_KEY,
  idOf: (item: string) => item,
  itemOf: (question: string) => question,
};

const answer = (isRight: boolean) => (round: GameRound) => ({
  round: rounds.answer(round, null, isRight),
});
const moveOn = (round: GameRound) => ({ round: rounds.moveOn(round) });

const items = Array.from({ length: 12 }, (_, index) => `item ${index}`);

type Loaded = {
  items: string[] | undefined;
  failure: { isRetrying: boolean; retry: () => void } | null;
};

// As the game gives them: the items, loaded, unless it says otherwise
const renderRounds = (loaded: Partial<Loaded> = {}) =>
  renderHook(
    ({ items, failure }: Loaded) =>
      useRounds({
        items,
        failure,
        startRound: rounds.start,
        bestScoreKey: KEY,
        mistakeBank,
      }),
    { initialProps: { items, failure: null, ...loaded } },
  );

type Rendered = ReturnType<typeof renderRounds>['result'];

const ready = async (result: Rendered) => {
  await waitFor(() => expect(result.current.status).toBe('ready'));
  const rounds = result.current;
  if (rounds.status !== 'ready') throw new Error('Not ready');
  return rounds;
};

// Answers each question of the round, right or wrong, and moves on
const playRound = async (result: Rendered, answers: boolean[]) => {
  for (const isRight of answers) {
    const { play } = await ready(result);
    act(() => play(answer(isRight)));
    act(() => play(moveOn));
  }
};

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('useRounds', () => {
  it('should be loading until the items arrive', () => {
    const { result } = renderRounds({ items: undefined });

    expect(result.current).toEqual({ status: 'loading', bestScore: null });
  });

  it('should start a round from the items once they arrive', async () => {
    const { result, rerender } = renderRounds({ items: undefined });

    rerender({ items, failure: null });

    expect(await ready(result)).toMatchObject({
      round: {
        phase: 'asking',
        progress: { number: 1, total: ROUND_LENGTH },
      },
      roundKey: 0,
      isFocusedOnStart: false,
      isNewBest: false,
      bestScore: null,
    });
  });

  it('should give the best score saved', async () => {
    localStorage.setItem(KEY, '7');
    const { result } = renderRounds();

    expect(await ready(result)).toMatchObject({ bestScore: 7 });
  });

  // The server has no storage
  it('should have no best score in the page’s HTML', () => {
    localStorage.setItem(KEY, '7');
    const Rounds = () => {
      const { status, bestScore } = useRounds({
        items: undefined, // As the browser loads them
        failure: null,
        startRound: rounds.start,
        bestScoreKey: KEY,
        mistakeBank,
      });
      return `${status} ${bestScore}`;
    };

    expect(renderToString(createElement(Rounds))).toBe('loading null');
  });

  it('should ask about the items the game gives', async () => {
    const { result } = renderRounds({ items: items.slice(0, 3) });

    expect((await ready(result)).round).toMatchObject({
      progress: { total: 3 },
    });
  });

  it.each([false, true])(
    'should report a failure, trying again: %s',
    (isRetrying) => {
      const failure = { isRetrying, retry: () => undefined };
      const { result } = renderRounds({ items: undefined, failure });

      expect(result.current).toMatchObject({ status: 'failed', isRetrying });
    },
  );

  it('should try again, and take the focus once the items arrive', async () => {
    const failure = { isRetrying: false, retry: vi.fn() };
    const { result, rerender } = renderRounds({ items: undefined, failure });
    const failed = result.current;
    if (failed.status !== 'failed') throw new Error('Not failed');

    act(() => failed.retry());
    expect(failure.retry).toHaveBeenCalledOnce();
    rerender({ items, failure: null });

    expect(await ready(result)).toMatchObject({ isFocusedOnStart: true });
  });

  it('should play a move on the round', async () => {
    const { result } = renderRounds();
    const { play } = await ready(result);

    act(() => play(answer(true)));

    expect((await ready(result)).round).toMatchObject({
      phase: 'answered',
      progress: { score: 1 },
    });
  });

  it('should play each move on the round that the last one left', async () => {
    const { result } = renderRounds();
    const { play } = await ready(result);

    act(() => {
      play(answer(true));
      play(moveOn);
    });

    expect((await ready(result)).round).toMatchObject({
      phase: 'asking',
      progress: { number: 2, score: 1 },
    });
  });

  it('should hand back what a move says to do', async () => {
    const { result } = renderRounds();
    const { play } = await ready(result);
    let played;

    act(() => {
      played = play((round) => ({
        ...answer(true)(round),
        announcement: '答啱！',
      }));
    });

    expect(played).toMatchObject({ announcement: '答啱！' });
    expect((await ready(result)).round).toBe(played!.round);
  });

  it('should play a move once, on the round that the last one left', async () => {
    const { result } = renderRounds();
    const { play } = await ready(result);
    const move = vi.fn(answer(true));

    act(() => {
      play(move);
      play(moveOn);
    });

    expect(move).toHaveBeenCalledOnce();
    expect((await ready(result)).round).toMatchObject({
      phase: 'asking',
      progress: { number: 2, score: 1 },
    });
  });

  it('should save the score once the round is over, as a new best', async () => {
    const { result } = renderRounds();

    await playRound(result, Array(10).fill(true));

    expect(await ready(result)).toMatchObject({
      round: { phase: 'finished', score: 10 },
      isNewBest: true,
      bestScore: 10,
    });
    expect(localStorage.getItem(KEY)).toBe('10');
  });

  it('should save a first round that scores 0, but not as a new best', async () => {
    const { result } = renderRounds();

    await playRound(result, Array(10).fill(false));

    expect(await ready(result)).toMatchObject({
      isNewBest: false,
      bestScore: 0,
    });
  });

  it('should keep a higher best score, and say there is no new best', async () => {
    localStorage.setItem(KEY, '9');
    const { result } = renderRounds();

    await playRound(result, [
      true,
      true,
      true,
      true,
      true,
      ...Array(5).fill(false),
    ]);

    expect(await ready(result)).toMatchObject({
      round: { phase: 'finished', score: 5 },
      isNewBest: false,
      bestScore: 9,
    });
  });

  it('should replace an invalid best score, showing none until then', async () => {
    localStorage.setItem(KEY, 'nonsense');
    const { result } = renderRounds();

    expect(await ready(result)).toMatchObject({ bestScore: null });
    await playRound(result, [true, true, true, ...Array(7).fill(false)]);

    expect(await ready(result)).toMatchObject({
      isNewBest: true,
      bestScore: 3,
    });
  });

  it('should save each round once', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const { result, rerender } = renderRounds();

    await playRound(result, Array(10).fill(true));
    // So that saving again would show
    localStorage.removeItem(KEY);
    const { play } = await ready(result);
    act(() => play(moveOn));
    rerender({ items, failure: null });

    expect(setItem.mock.calls.filter(([key]) => key === KEY)).toHaveLength(1);
  });

  it('should still play, without a best score, when the storage is blocked', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('The storage is blocked');
    });
    const { result } = renderRounds();

    await playRound(result, Array(10).fill(true));

    expect(await ready(result)).toMatchObject({
      round: { phase: 'finished', score: 10 },
      isNewBest: false,
      bestScore: null,
    });
  });

  it('should show a best score saved in another tab', async () => {
    const { result } = renderRounds();
    await ready(result);

    act(() => {
      localStorage.setItem(KEY, '7');
      dispatchEvent(new StorageEvent('storage', { key: KEY }));
    });

    expect(result.current.bestScore).toBe(7);
  });

  it('should start a new round with a new key, taking the focus', async () => {
    const { result } = renderRounds();
    await playRound(result, Array(10).fill(true));
    const { restart } = await ready(result);

    act(() => restart());

    expect(await ready(result)).toMatchObject({
      round: { phase: 'asking', progress: { number: 1, score: 0 } },
      roundKey: 1,
      isFocusedOnStart: true,
      isNewBest: false,
      bestScore: 10,
    });
  });
});

describe('the mistake bank of useRounds', () => {
  const keepMistakes = (counts: Record<string, number>) =>
    localStorage.setItem(BANK_KEY, JSON.stringify(counts));
  const keptMistakes = () =>
    JSON.parse(localStorage.getItem(BANK_KEY) ?? '{}') as unknown;

  const currentQuestion = async (result: Rendered) => {
    const { round } = await ready(result);
    if (round.phase === 'finished') throw new Error('Finished');
    return round.question;
  };

  // A round from a bank that holds these, once it is on
  const renderMistakes = async (counts: Record<string, number>) => {
    keepMistakes(counts);
    const rendered = renderRounds();
    const { switchTo } = await ready(rendered.result);
    act(() => switchTo('mistakes'));
    return rendered;
  };

  it('should start with every item, and an empty bank', async () => {
    const { result } = renderRounds();

    expect(await ready(result)).toMatchObject({
      kind: 'all',
      mistakeCount: 0,
      rightAnswersNeeded: 0,
    });
  });

  it('should start with every item even when the bank holds some', async () => {
    keepMistakes({ 'item 1': 0 });
    const { result } = renderRounds();

    expect(await ready(result)).toMatchObject({
      kind: 'all',
      round: { progress: { total: ROUND_LENGTH } },
      mistakeCount: 1,
    });
  });

  it('should put a question answered wrong in the bank at once', async () => {
    const { result } = renderRounds();
    const question = await currentQuestion(result);
    const { play } = await ready(result);

    act(() => play(answer(false)));

    expect(await ready(result)).toMatchObject({
      mistakeCount: 1,
      rightAnswersNeeded: 3,
    });
    expect(keptMistakes()).toEqual({ [question]: 0 });
  });

  it('should leave the bank alone after a right answer to another question', async () => {
    const { result } = renderRounds();

    await playRound(result, Array(10).fill(true));

    expect(await ready(result)).toMatchObject({ mistakeCount: 0 });
    expect(localStorage.getItem(BANK_KEY)).toBeNull();
  });

  it('should count a right answer in a round of every item too', async () => {
    keepMistakes({ 'item 0': 1 });
    const { result } = renderRounds({ items: ['item 0'] });

    await playRound(result, [true]);

    expect(await ready(result)).toMatchObject({ kind: 'all' });
    expect(keptMistakes()).toEqual({ 'item 0': 2 });
  });

  it('should count each answer once', async () => {
    keepMistakes({ 'item 0': 0 });
    const { result } = renderRounds({ items: ['item 0'] });
    const { play } = await ready(result);

    act(() => {
      play(answer(true));
      play(answer(true));
    });

    expect(keptMistakes()).toEqual({ 'item 0': 1 });
  });

  it('should play only the questions in the bank, in a shorter round', async () => {
    const { result } = await renderMistakes({ 'item 2': 0, 'item 5': 1 });

    const { kind, round, roundKey, isFocusedOnStart } = await ready(result);

    expect(kind).toBe('mistakes');
    if (round.phase !== 'asking') throw new Error('Not asking');
    expect(round.questions.toSorted()).toEqual(['item 2', 'item 5']);
    expect(round.progress.total).toBe(2);
    expect({ roundKey, isFocusedOnStart }).toEqual({
      roundKey: 1,
      isFocusedOnStart: true,
    });
  });

  it('should ask 10 questions when the bank holds more', async () => {
    const { result } = await renderMistakes(
      Object.fromEntries(items.map((item) => [item, 0])),
    );

    expect(await ready(result)).toMatchObject({
      mistakeCount: 12,
      round: { progress: { total: ROUND_LENGTH } },
    });
  });

  it('should make the questions of the bank from every item', async () => {
    keepMistakes({ 'item 2': 0 });
    const startRound = vi.fn(rounds.start);
    const { result } = renderHook(() =>
      useRounds({
        items,
        failure: null,
        startRound,
        bestScoreKey: KEY,
        mistakeBank,
      }),
    );
    const { switchTo } = await ready(result);

    act(() => switchTo('mistakes'));

    expect(startRound).toHaveBeenLastCalledWith(items, expect.any(Function), [
      'item 2',
    ]);
  });

  it('should drop the round being played when it switches', async () => {
    const { result } = await renderMistakes({ 'item 2': 0, 'item 5': 0 });
    const { play } = await ready(result);
    act(() => play(answer(true)));
    const { switchTo } = await ready(result);

    act(() => switchTo('all'));

    expect(await ready(result)).toMatchObject({
      kind: 'all',
      roundKey: 2,
      round: {
        phase: 'asking',
        progress: { number: 1, total: ROUND_LENGTH, score: 0 },
      },
    });
  });

  it('should go on with the round when it switches to the kind being played', async () => {
    const { result } = renderRounds();
    const { round, switchTo } = await ready(result);

    act(() => switchTo('all'));

    const after = await ready(result);
    expect(after.round).toBe(round);
    expect(after.roundKey).toBe(0);
  });

  it('should not switch to an empty bank', async () => {
    const { result } = renderRounds();
    const { round, switchTo } = await ready(result);

    act(() => switchTo('mistakes'));

    expect(await ready(result)).toMatchObject({ kind: 'all', roundKey: 0 });
    expect((await ready(result)).round).toBe(round);
  });

  it('should play another round of the bank', async () => {
    const { result } = await renderMistakes({ 'item 2': 0 });
    await playRound(result, [true]);
    const { restart } = await ready(result);

    act(() => restart());

    expect(await ready(result)).toMatchObject({
      kind: 'mistakes',
      roundKey: 2,
      round: { phase: 'asking', question: 'item 2', progress: { total: 1 } },
    });
  });

  it('should say how many more right answers a question needs', async () => {
    const { result } = await renderMistakes({ 'item 2': 1 });
    const { play } = await ready(result);
    expect(await ready(result)).toMatchObject({ rightAnswersNeeded: 2 });

    act(() => play(answer(true)));

    expect(await ready(result)).toMatchObject({ rightAnswersNeeded: 1 });
  });

  it.each([
    [1, true, '仲差 1 次'],
    [2, true, '已移出錯題庫'],
    [2, false, '由頭計過'],
  ])(
    'should note after an answer, with %i kept and right: %s, %s',
    async (count, isRight, note) => {
      const { result } = await renderMistakes({ 'item 2': count });
      const { play, mistakeNote } = await ready(result);
      expect(mistakeNote).toBe('');

      act(() => play(answer(isRight)));
      expect(await ready(result)).toMatchObject({ mistakeNote: note });

      act(() => play(moveOn));
      expect(await ready(result)).toMatchObject({ mistakeNote: '' });
    },
  );

  it('should have no note in a round of every item', async () => {
    const { result } = renderRounds();
    const { play } = await ready(result);

    act(() => play(answer(false)));

    expect(await ready(result)).toMatchObject({ mistakeNote: '' });
  });

  it('should empty the bank, and then play no more of it', async () => {
    const { result } = await renderMistakes({ 'item 2': 2 });
    const { play } = await ready(result);
    act(() => play(answer(true)));
    expect(await ready(result)).toMatchObject({
      rightAnswersNeeded: 0,
      mistakeCount: 0,
    });

    act(() => play(moveOn));
    const { restart } = await ready(result);
    act(() => restart());

    expect(await ready(result)).toMatchObject({
      kind: 'mistakes',
      roundKey: 1,
      mistakeCount: 0,
      round: { phase: 'finished', score: 1, total: 1 },
    });
  });

  it('should never save a round of the bank as the best score', async () => {
    const ids = items.slice(0, ROUND_LENGTH);
    const { result } = await renderMistakes(
      Object.fromEntries(ids.map((id) => [id, 0])),
    );

    await playRound(result, Array(ROUND_LENGTH).fill(true));

    expect(await ready(result)).toMatchObject({
      round: { phase: 'finished', score: 10 },
      isNewBest: false,
      bestScore: null,
    });
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('should save the best score again back in a round of every item', async () => {
    const { result } = await renderMistakes({ 'item 2': 0 });
    const { switchTo } = await ready(result);
    act(() => switchTo('all'));

    await playRound(result, Array(10).fill(true));

    expect(await ready(result)).toMatchObject({
      isNewBest: true,
      bestScore: 10,
    });
  });

  // Such as an idiom removed, or a phrase whose reading was corrected
  it('should neither count nor ask a question that no longer exists', async () => {
    const { result } = await renderMistakes({ 'item 2': 0, 'item 99': 0 });

    expect(await ready(result)).toMatchObject({
      mistakeCount: 1,
      round: { questions: ['item 2'] },
    });
  });

  it('should show at once what another tab puts in the bank', async () => {
    const { result } = renderRounds();
    await ready(result);

    act(() => {
      keepMistakes({ 'item 2': 0 });
      dispatchEvent(new StorageEvent('storage', { key: BANK_KEY }));
    });

    expect(await ready(result)).toMatchObject({ mistakeCount: 1 });
  });

  it('should still play, with an empty bank, when the storage is blocked', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('The storage is blocked');
    });
    const { result } = renderRounds();

    await playRound(result, Array(10).fill(false));

    expect(await ready(result)).toMatchObject({
      round: { phase: 'finished', score: 0 },
      mistakeCount: 0,
    });
  });
});
