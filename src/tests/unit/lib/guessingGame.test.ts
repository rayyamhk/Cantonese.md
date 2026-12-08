import { describe, expect, it } from 'vitest';
import {
  choose,
  createRound,
  getScoreMessage,
  isCelebrated,
  moveOn,
  pickOptions,
  resultOf,
  ROUND_LENGTH,
  startRound,
  type Round,
} from '@/lib/guessingGame';
import { createSummaries, createSummary } from '../mocks/summaries';

// Entries named after their answers, so a test can read which answers were offered
const withAnswers = (answers: string[]) =>
  answers.map((answer, index) =>
    createSummary(`${index + 1}`.padStart(3, '0'), { answer }),
  );

describe('createRound', () => {
  it('should ask about 10 different entries', () => {
    const entries = createSummaries(30);

    for (let i = 0; i < 50; i++) {
      const fileNames = createRound(entries).map(({ entry }) => entry.fileName);
      expect(fileNames).toHaveLength(ROUND_LENGTH);
      expect(new Set(fileNames).size).toBe(ROUND_LENGTH);
    }
  });

  it('should ask about every entry when there are fewer than 10', () => {
    const fileNames = createRound(createSummaries(6)).map(
      ({ entry }) => entry.fileName,
    );
    expect(fileNames.toSorted()).toEqual([
      '001',
      '002',
      '003',
      '004',
      '005',
      '006',
    ]);
  });

  it('should give every entry the same chance', () => {
    const entries = createSummaries(20);
    const counts = new Map<string, number>();

    for (let i = 0; i < 2000; i++) {
      createRound(entries).forEach(({ entry }) =>
        counts.set(entry.fileName, (counts.get(entry.fileName) ?? 0) + 1),
      );
    }

    // Each entry is in half of the rounds: 1000 times, give or take
    expect(counts.size).toBe(20);
    counts.forEach((count) => expect(count).toBeGreaterThan(850));
    counts.forEach((count) => expect(count).toBeLessThan(1150));
  });

  it('should offer the answer of each entry among its options', () => {
    createRound(createSummaries(30)).forEach(({ entry, options }) =>
      expect(options).toContain(entry.answer),
    );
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

describe('isCelebrated', () => {
  it.each([
    [10, true],
    [8, true],
    [7, false],
    [0, false],
  ])('should celebrate a score of %i out of 10: %s', (score, expected) => {
    expect(isCelebrated(score, 10)).toBe(expected);
  });

  it('should judge a short round by its share of right answers', () => {
    expect(isCelebrated(5, 6)).toBe(true);
    expect(isCelebrated(4, 6)).toBe(false);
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

  it('should start by asking the first of 10 questions', () => {
    expect(startRound(entries)).toMatchObject({
      phase: 'asking',
      number: 1,
      total: ROUND_LENGTH,
      isLast: false,
      answeredCount: 0,
      score: 0,
      streak: 0,
    });
  });

  it('should count a right answer', () => {
    const round = startRound(entries);
    expect(answer(round, true)).toMatchObject({
      phase: 'answered',
      choice: rightOf(round),
      isRight: true,
      answeredCount: 1,
      score: 1,
      streak: 1,
    });
  });

  it('should not count a wrong answer', () => {
    const round = startRound(entries);
    expect(answer(round, false)).toMatchObject({
      phase: 'answered',
      choice: wrongOf(round),
      isRight: false,
      answeredCount: 1,
      score: 0,
      streak: 0,
    });
  });

  it('should count a streak of right answers in a row', () => {
    expect(play([true, true, true])).toMatchObject({ score: 3, streak: 3 });
  });

  it('should end a streak on a wrong answer, keeping the score', () => {
    const round = answer(play([true, true]), false);
    expect(round).toMatchObject({ score: 2, streak: 0 });
    expect(moveOn(answer(moveOn(round), true))).toMatchObject({
      score: 3,
      streak: 1,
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

  it('should not move on before an answer', () => {
    const round = startRound(entries);
    expect(moveOn(round)).toBe(round);
  });

  it('should move on to another question', () => {
    const first = startRound(entries);
    const second = moveOn(answer(first, true));

    expect(second).toMatchObject({
      phase: 'asking',
      number: 2,
      answeredCount: 1,
      score: 1,
      streak: 1,
    });
    expect(asked(second).entry).not.toBe(asked(first).entry);
  });

  it('should finish after the last question with a score', () => {
    const last = play(Array.from({ length: 9 }, () => true));
    expect(last).toMatchObject({ phase: 'asking', number: 10, isLast: true });

    expect(moveOn(answer(last, false))).toEqual({
      phase: 'finished',
      score: 9,
      total: 10,
      message: getScoreMessage(9, 10),
      isCelebrated: true,
    });
  });

  it('should not celebrate a low score', () => {
    const round = play(Array.from({ length: 10 }, (_, index) => index < 3));
    expect(round).toMatchObject({
      phase: 'finished',
      score: 3,
      isCelebrated: false,
    });
  });

  it('should stay finished', () => {
    const round = play(Array.from({ length: 10 }, () => true));
    expect(moveOn(round)).toBe(round);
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
