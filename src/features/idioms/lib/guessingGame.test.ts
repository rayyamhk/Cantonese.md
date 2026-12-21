import { describe, expect, it } from 'vitest';
import { createTestIdioms, createTestIdiom } from '@/testing/mocks/idioms';
import {
  getScoreMessage,
  type GuessingAction,
  pickOptions,
  playGuessing,
  resultOf,
  startRound,
  type Round,
} from './guessingGame';

const choose = (option: string): GuessingAction => ({
  type: 'choose',
  option,
});
const moveOn: GuessingAction = { type: 'moveOn' };

// The round that a move leaves
const after = (round: Round, action: GuessingAction) =>
  playGuessing(round, action).round;

// Entries named after their answers, so a test can read which answers were offered
const withAnswers = (answers: string[]) =>
  answers.map((answer, index) =>
    createTestIdiom(`${index + 1}`.padStart(3, '0'), { answer }),
  );

describe('startRound', () => {
  it('should offer the answer of each entry among its options', () => {
    let round = startRound(createTestIdioms(30));
    while (round.phase !== 'finished') {
      expect(round.question.options).toContain(round.question.entry.answer);
      round = after(after(round, choose(round.question.entry.answer)), moveOn);
    }
  });
});

describe('pickOptions', () => {
  it('should offer 4 different options, one of them the answer', () => {
    const entries = withAnswers([
      '甲乙',
      '丙丁',
      '戊己',
      '庚辛',
      '壬癸',
      '子丑',
    ]);

    for (let i = 0; i < 100; i++) {
      const options = pickOptions(entries[0]!, entries);
      expect(options).toHaveLength(4);
      expect(new Set(options).size).toBe(4);
      expect(options.filter((option) => option === '甲乙')).toHaveLength(1);
    }
  });

  it('should put the answer in every place', () => {
    const entries = withAnswers(['甲乙', '丙丁', '戊己', '庚辛']);
    const places = new Set<number>();

    for (let i = 0; i < 200; i++) {
      places.add(pickOptions(entries[0]!, entries).indexOf('甲乙'));
    }

    expect([...places].toSorted()).toEqual([0, 1, 2, 3]);
  });

  it('should not offer the answer twice when another entry has the same answer', () => {
    const entries = withAnswers([
      '噏得就噏',
      '噏得就噏',
      '丙丁戊',
      '庚辛壬',
      '子丑寅',
    ]);

    for (let i = 0; i < 100; i++) {
      const options = pickOptions(entries[0]!, entries);
      expect(options.toSorted()).toEqual(
        ['丙丁戊', '子丑寅', '庚辛壬', '噏得就噏'].toSorted(),
      );
    }
  });

  it('should offer only answers within one character of the answer when there are enough', () => {
    const entries = withAnswers([
      '甲乙丙丁戊', // The answer: 5 characters
      '一二三四', // 4
      '一二三四五六', // 6
      '一二三四五', // 5
      '一二', // 2: too short
      '一二三四五六七八', // 8: too long
    ]);

    for (let i = 0; i < 100; i++) {
      expect(pickOptions(entries[0]!, entries).toSorted()).toEqual(
        ['甲乙丙丁戊', '一二三四', '一二三四五六', '一二三四五'].toSorted(),
      );
    }
  });

  it('should fill up with other answers when too few are close in length', () => {
    const entries = withAnswers([
      '甲乙丙丁戊六七八', // The answer: 8 characters
      '一二三四五六七', // 7: close
      '一二', // 2
      '一二三', // 3
    ]);

    expect(pickOptions(entries[0]!, entries).toSorted()).toEqual(
      ['甲乙丙丁戊六七八', '一二三四五六七', '一二', '一二三'].toSorted(),
    );
  });

  it('should offer what there is when there are fewer than 4 answers', () => {
    const entries = withAnswers(['甲乙', '丙丁']);
    expect(pickOptions(entries[0]!, entries).toSorted()).toEqual(
      ['甲乙', '丙丁'].toSorted(),
    );
  });
});

describe('getScoreMessage', () => {
  it.each([
    [10, '歇後語大師！'],
    [9, '好犀利！差少少就全中'],
    [8, '好犀利！差少少就全中'],
    [7, '唔錯喎，再接再厲！'],
    [5, '唔錯喎，再接再厲！'],
    [4, '慢慢嚟，多玩幾次就熟'],
    [1, '慢慢嚟，多玩幾次就熟'],
    [0, '唔緊要，睇吓解釋再試過！'],
  ])('should praise a score of %i out of 10', (score, message) => {
    expect(getScoreMessage(score, 10)).toBe(message);
  });

  it('should judge a short round by its share of right answers', () => {
    expect(getScoreMessage(6, 6)).toBe('歇後語大師！');
    expect(getScoreMessage(3, 6)).toBe('唔錯喎，再接再厲！');
  });
});

describe('a round', () => {
  // Different answers of the same length, so that every question has 4 options
  const entries = withAnswers(
    Array.from({ length: 12 }, (_, index) => `答案${index + 10}`),
  );

  const asked = (round: Round) => {
    if (round.phase === 'finished') throw new Error('The round is over');
    return round.question;
  };

  const rightOf = (round: Round) => asked(round).entry.answer;
  const wrongOf = (round: Round) =>
    asked(round).options.find((option) => option !== rightOf(round))!;

  const answer = (round: Round, isRight: boolean) =>
    after(round, choose(isRight ? rightOf(round) : wrongOf(round)));

  // Answers each question in turn, right or wrong, and moves on
  const play = (answers: boolean[]) =>
    answers.reduce(
      (round, isRight) => after(answer(round, isRight), moveOn),
      startRound(entries),
    );

  it('should take a right choice, say so and move the focus to the paper', () => {
    const round = startRound(entries);
    const move = playGuessing(round, choose(rightOf(round)));

    expect(move).toMatchObject({
      round: {
        phase: 'answered',
        answered: { choice: rightOf(round) },
        isRight: true,
        progress: { score: 1 },
      },
      focus: 'paper',
      announcement: '答啱！',
    });
  });

  it('should take a wrong choice, say the answer and move the focus to the paper', () => {
    const round = startRound(entries);
    const move = playGuessing(round, choose(wrongOf(round)));

    expect(move).toMatchObject({
      round: {
        phase: 'answered',
        answered: { choice: wrongOf(round) },
        isRight: false,
        progress: { score: 0 },
      },
      focus: 'paper',
      announcement: `答錯！答案係「${rightOf(round)}」`,
    });
  });

  it.each([
    ['to the next question', 0, { phase: 'asking', progress: { number: 2 } }],
    ['to the score after the last', 9, { phase: 'finished', score: 10 }],
  ])(
    'should move on %s, clearing what was said and moving the focus to the paper',
    (_, answered, next) => {
      const round = answer(play(Array(answered).fill(true)), true);

      expect(playGuessing(round, moveOn)).toMatchObject({
        round: next,
        focus: 'paper',
        announcement: '',
      });
    },
  );

  // Each gives the round as it is, and what the reader tries to do to it
  const asked1 = () => startRound(entries);
  const answered1 = () => answer(asked1(), false);
  const finished = () => play(Array(10).fill(true));

  it.each<[string, () => Round, (round: Round) => GuessingAction]>([
    ['a second choice', answered1, (round) => choose(rightOf(round))],
    ['an option that it does not offer', asked1, () => choose('冇呢個答案')],
    ['moving on before an answer', asked1, () => moveOn],
    ['a choice once the round is over', finished, () => choose('答案10')],
    ['moving on once the round is over', finished, () => moveOn],
  ])(
    'should refuse %s, changing nothing and doing nothing',
    (_, toRound, toAction) => {
      const round = toRound();
      const move = playGuessing(round, toAction(round));

      expect(move).toStrictEqual({ round });
      expect(move.round).toBe(round);
    },
  );

  it('should mark no option before an answer', () => {
    const round = startRound(entries);
    asked(round).options.forEach((option) =>
      expect(resultOf(round, option)).toBeUndefined(),
    );
  });

  it('should mark the answer right and a wrong choice wrong', () => {
    const round = answer(startRound(entries), false);
    const results = asked(round).options.map((option) =>
      resultOf(round, option),
    );

    expect(resultOf(round, rightOf(round))).toBe('right');
    expect(resultOf(round, wrongOf(round))).toBe('wrong');
    expect(results.filter((result) => result === undefined)).toHaveLength(2);
  });

  it('should mark only the answer after a right answer', () => {
    const round = answer(startRound(entries), true);
    const results = asked(round).options.map((option) =>
      resultOf(round, option),
    );

    expect(results.filter(Boolean)).toEqual(['right']);
  });
});
