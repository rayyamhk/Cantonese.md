import { describe, expect, it } from 'vitest';
import { createRounds, ROUND_LENGTH, type Round } from './round';

// A made-up game: each question is a number, typed out while asking, and
// answered with what was typed
type Question = { value: number };
type Asking = { typed: string };
type Answered = { given: string };
type GameRound = Round<Question, Asking, Answered>;

const rounds = createRounds<number, Question, Asking, Answered>({
  toQuestion: (value) => ({ value }),
  startAsking: () => ({ typed: '' }),
});

const pool = (size: number) =>
  Array.from({ length: size }, (_, index) => index);

// Picks the first item left, so a round asks the pool in order
const inOrder = () => 0;

const asking = (round: GameRound) => {
  if (round.phase !== 'asking') throw new Error('Not asking');
  return round;
};

const answer = (round: GameRound, isRight: boolean) =>
  rounds.answer(round, { given: isRight ? 'right' : 'wrong' }, isRight);

// Answers each question in turn, right or wrong, and moves on
const play = (answers: boolean[], size = 20) =>
  answers.reduce(
    (round, isRight) => rounds.moveOn(answer(round, isRight)),
    rounds.start(pool(size), inOrder),
  );

// The items a round asks about, in the order it asks them
const askAll = (size: number) => {
  const asked: number[] = [];
  let round = rounds.start(pool(size));
  while (round.phase !== 'finished') {
    asked.push(round.question.value);
    round = rounds.moveOn(answer(round, true));
  }
  return asked;
};

describe('createRounds', () => {
  it('should ask about 10 different items', () => {
    for (let i = 0; i < 50; i++) {
      const asked = askAll(30);
      expect(asked).toHaveLength(ROUND_LENGTH);
      expect(new Set(asked).size).toBe(ROUND_LENGTH);
    }
  });

  it('should ask about every item when there are fewer than 10', () => {
    expect(askAll(6).toSorted()).toEqual(pool(6));
  });

  it('should finish at once without items, and not celebrate', () => {
    expect(rounds.start([])).toEqual({
      phase: 'finished',
      score: 0,
      total: 0,
      isCelebrated: false,
    });
  });

  it('should give every item the same chance', () => {
    const counts = new Map<number, number>();

    for (let i = 0; i < 2000; i++) {
      askAll(20).forEach((value) =>
        counts.set(value, (counts.get(value) ?? 0) + 1),
      );
    }

    // Each item is in half of the rounds: 1000 times, give or take
    expect(counts.size).toBe(20);
    counts.forEach((count) => expect(count).toBeGreaterThan(850));
    counts.forEach((count) => expect(count).toBeLessThan(1150));
  });

  it('should pick by the random numbers it is given', () => {
    const round = asking(rounds.start(pool(20), () => 0.99));

    expect(round.question).toEqual({ value: 19 });
  });

  it('should make each question from its item, the pool and the random numbers', () => {
    const items = pool(3);
    const calls: unknown[][] = [];
    const recording = createRounds<number, number, null, null>({
      toQuestion: (...args) => {
        calls.push(args);
        return args[0];
      },
      startAsking: () => null,
    });

    recording.start(items, inOrder);

    expect(calls).toEqual([
      [0, items, inOrder],
      [1, items, inOrder],
      [2, items, inOrder],
    ]);
  });

  it('should ask the questions it is given, in their order', () => {
    const questions = [{ value: 3 }, { value: 1 }, { value: 2 }];

    expect(rounds.startWith(questions)).toMatchObject({
      phase: 'asking',
      questions,
      question: { value: 3 },
      progress: { number: 1, total: 3, score: 0, streak: 0 },
    });
  });

  it('should pick only from the candidates, and make questions from the pool', () => {
    const calls: unknown[][] = [];
    const recording = createRounds<number, number, null, null>({
      toQuestion: (...args) => {
        calls.push(args);
        return args[0];
      },
      startAsking: () => null,
    });

    const round = recording.start(pool(20), inOrder, [12, 5]);

    expect(round).toMatchObject({ questions: [12, 5], progress: { total: 2 } });
    expect(calls).toEqual([
      [12, pool(20), inOrder],
      [5, pool(20), inOrder],
    ]);
  });

  it('should ask 10 of the candidates when there are more', () => {
    const candidates = pool(40).slice(20);

    const round = asking(rounds.start(pool(40), Math.random, candidates));

    expect(round.questions).toHaveLength(ROUND_LENGTH);
    round.questions.forEach(({ value }) => expect(candidates).toContain(value));
  });

  it('should start by asking the first of 10 questions, with its state', () => {
    expect(rounds.start(pool(20), inOrder)).toEqual({
      phase: 'asking',
      questions: pool(10).map((value) => ({ value })),
      question: { value: 0 },
      progress: {
        number: 1,
        total: ROUND_LENGTH,
        isLast: false,
        answeredCount: 0,
        score: 0,
        streak: 0,
      },
      asking: { typed: '' },
    });
  });

  it('should change the state of the question being asked', () => {
    const round = rounds.update(rounds.start(pool(20)), ({ typed }) => ({
      typed: `${typed}1`,
    }));

    expect(asking(round).asking).toEqual({ typed: '1' });
  });

  it('should leave an answered question as it was', () => {
    const round = answer(rounds.start(pool(20)), true);

    expect(rounds.update(round, () => ({ typed: '1' }))).toBe(round);
  });

  it('should count a right answer', () => {
    expect(answer(rounds.start(pool(20)), true)).toMatchObject({
      phase: 'answered',
      answered: { given: 'right' },
      isRight: true,
      progress: { number: 1, answeredCount: 1, score: 1, streak: 1 },
    });
  });

  it('should not count a wrong answer', () => {
    expect(answer(rounds.start(pool(20)), false)).toMatchObject({
      phase: 'answered',
      answered: { given: 'wrong' },
      isRight: false,
      progress: { number: 1, answeredCount: 1, score: 0, streak: 0 },
    });
  });

  it('should keep the first answer', () => {
    const round = answer(rounds.start(pool(20)), false);

    expect(answer(round, true)).toBe(round);
  });

  it('should not move on before an answer', () => {
    const round = rounds.start(pool(20));

    expect(rounds.moveOn(round)).toBe(round);
  });

  it('should move on to the next question, with a new state', () => {
    const first = rounds.update(rounds.start(pool(20), inOrder), () => ({
      typed: '1',
    }));
    const second = rounds.moveOn(answer(first, true));

    expect(second).toMatchObject({
      phase: 'asking',
      question: { value: 1 },
      progress: { number: 2, answeredCount: 1, score: 1, streak: 1 },
      asking: { typed: '' },
    });
  });

  it('should count right answers in a row, from 0 after a wrong one', () => {
    const answers = [true, true, false, true];
    const streaks = answers.map(
      (_, index) => asking(play(answers.slice(0, index + 1))).progress.streak,
    );

    expect(streaks).toEqual([1, 2, 0, 1]);
  });

  it('should keep the score when a streak ends', () => {
    expect(asking(play([true, true, false])).progress).toMatchObject({
      score: 2,
      streak: 0,
    });
  });

  it('should say which question is the last', () => {
    expect(asking(play([])).progress.isLast).toBe(false);
    expect(asking(play(Array(8).fill(true))).progress.isLast).toBe(false);
    expect(asking(play(Array(9).fill(true))).progress.isLast).toBe(true);
  });

  it('should finish after the last question with a score', () => {
    const answers = Array.from({ length: 10 }, (_, index) => index !== 4);

    expect(play(answers)).toEqual({
      phase: 'finished',
      score: 9,
      total: 10,
      isCelebrated: true,
    });
  });

  it.each([
    [10, 10, true],
    [8, 10, true],
    [7, 10, false],
    [0, 10, false],
    [5, 6, true],
    [4, 6, false],
  ])('should celebrate %i out of %i: %s', (score, total, isCelebrated) => {
    const answers = Array.from({ length: total }, (_, index) => index < score);

    expect(play(answers, total)).toMatchObject({
      phase: 'finished',
      score,
      total,
      isCelebrated,
    });
  });

  it('should stay finished', () => {
    const round = play(Array(10).fill(true));

    expect(rounds.moveOn(round)).toBe(round);
    expect(answer(round, true)).toBe(round);
    expect(rounds.update(round, () => ({ typed: '1' }))).toBe(round);
  });
});
