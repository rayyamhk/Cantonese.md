import { describe, expect, it } from 'vitest';
import {
  choose,
  getScoreMessage,
  moveOn,
  pickOptions,
  resultOf,
  startRound,
  type Round,
} from '@/lib/games/guessingGame';
import { createSummaries, createSummary } from '@/testing/mocks/summaries';

// Entries named after their answers, so a test can read which answers were offered
const withAnswers = (answers: string[]) =>
  answers.map((answer, index) =>
    createSummary(`${index + 1}`.padStart(3, '0'), { answer }),
  );

describe('startRound', () => {
  it('should offer the answer of each entry among its options', () => {
    let round = startRound(createSummaries(30));
    while (round.phase !== 'finished') {
      expect(round.question.options).toContain(round.question.entry.answer);
      round = moveOn(choose(round, round.question.entry.answer));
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
    choose(round, isRight ? rightOf(round) : wrongOf(round));

  // Answers each question in turn, right or wrong, and moves on
  const play = (answers: boolean[]) =>
    answers.reduce(
      (round, isRight) => moveOn(answer(round, isRight)),
      startRound(entries),
    );

  it('should take a right choice', () => {
    const round = startRound(entries);
    expect(answer(round, true)).toMatchObject({
      phase: 'answered',
      answered: { choice: rightOf(round) },
      isRight: true,
      progress: { score: 1 },
    });
  });

  it('should take a wrong choice', () => {
    const round = startRound(entries);
    expect(answer(round, false)).toMatchObject({
      phase: 'answered',
      answered: { choice: wrongOf(round) },
      isRight: false,
      progress: { score: 0 },
    });
  });

  it('should keep the first answer', () => {
    const round = answer(startRound(entries), false);
    expect(choose(round, rightOf(round))).toBe(round);
  });

  it('should take only an option that it offers', () => {
    const round = startRound(entries);
    expect(choose(round, '冇呢個答案')).toBe(round);
  });

  it('should take no choice once the round is over', () => {
    const round = play(Array.from({ length: 10 }, () => true));
    expect(choose(round, '答案10')).toBe(round);
  });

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
