// The rules every round of a game shares: up to 10 questions about different
// items, each asked and then answered, with a score and a streak, then a score
// at the end. A game supplies its questions and what it keeps while asking and
// once answered, and knows nothing of how a round moves on.

import { sample } from '@/lib/sample';

export const ROUND_LENGTH = 10;

// A share of right answers that deserves confetti
export const CELEBRATED_SHARE = 0.8;

// How far a round has got, as a question shows it
type Progress = {
  number: number; // From 1
  total: number;
  isLast: boolean;
  answeredCount: number;
  score: number;
  streak: number; // Right answers in a row
};

// A round moves from asking to answered for each question, then finishes.
// What a game keeps while asking, and once answered, is its own.
export type Round<Question, Asking, Answered> =
  | {
      phase: 'asking';
      questions: Question[];
      question: Question;
      progress: Progress;
      asking: Asking;
    }
  | {
      phase: 'answered';
      questions: Question[];
      question: Question;
      progress: Progress;
      answered: Answered;
      isRight: boolean;
    }
  | {
      phase: 'finished';
      score: number;
      total: number;
      isCelebrated: boolean;
    };

type RoundRules<Item, Question, Asking> = {
  // Makes the question about an item picked from the pool
  toQuestion: (item: Item, pool: Item[], random: () => number) => Question;
  // What a question starts with while it is asked
  startAsking: (question: Question) => Asking;
};

// The rounds of one game, bound to its rules
export const createRounds = <Item, Question, Asking, Answered>({
  toQuestion,
  startAsking,
}: RoundRules<Item, Question, Asking>) => {
  type GameRound = Round<Question, Asking, Answered>;

  const ask = (
    questions: Question[],
    index: number,
    score: number,
    streak: number,
  ): GameRound => {
    const total = questions.length;
    const question = questions[index];

    if (question === undefined) {
      return {
        phase: 'finished',
        score,
        total,
        isCelebrated: score / total >= CELEBRATED_SHARE,
      };
    }
    return {
      phase: 'asking',
      questions,
      question,
      progress: {
        number: index + 1,
        total,
        isLast: index === total - 1,
        answeredCount: index,
        score,
        streak,
      },
      asking: startAsking(question),
    };
  };

  // Asks the questions a game picked itself, in their order
  const startWith = (questions: Question[]): GameRound =>
    ask(questions, 0, 0, 0);

  // Asks about items picked from the pool, the first of them first. A round that
  // may ask only about some of the pool, such as the reader's mistakes, names
  // them as the candidates.
  const start = (
    pool: Item[],
    random = Math.random,
    candidates = pool,
  ): GameRound =>
    startWith(
      sample(candidates, ROUND_LENGTH, random).map((item) =>
        toQuestion(item, pool, random),
      ),
    );

  // Changes what the game keeps while the question is asked
  const update = (
    round: GameRound,
    change: (asking: Asking) => Asking,
  ): GameRound =>
    round.phase === 'asking'
      ? { ...round, asking: change(round.asking) }
      : round;

  // Answers the question. An answer cannot change.
  const answer = (
    round: GameRound,
    answered: Answered,
    isRight: boolean,
  ): GameRound => {
    if (round.phase !== 'asking') {
      return round;
    }
    const { questions, question, progress } = round;
    return {
      phase: 'answered',
      questions,
      question,
      progress: {
        ...progress,
        answeredCount: progress.number,
        score: progress.score + (isRight ? 1 : 0),
        streak: isRight ? progress.streak + 1 : 0,
      },
      answered,
      isRight,
    };
  };

  // Moves on from an answered question to the next, or to the score
  const moveOn = (round: GameRound): GameRound =>
    round.phase === 'answered'
      ? ask(
          round.questions,
          round.progress.number,
          round.progress.score,
          round.progress.streak,
        )
      : round;

  return { start, startWith, update, answer, moveOn };
};
