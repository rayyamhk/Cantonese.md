import { describe, expect, it } from 'vitest';
import {
  isPlayable,
  moveOn,
  startRound,
  moveTo,
  revealAnswer,
  shownProblems,
  submit,
  typeSyllables,
  type Phrase,
  type Round,
} from '@/lib/jyutpingGame';

const createPhrase = (text: string, jyutping: string): Phrase => ({
  text,
  jyutping,
  source: { contentType: 'idioms', fileName: text },
});

// Phrases named 001, 002, ..., each read as one syllable
const createPhrases = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    createPhrase(String(index + 1).padStart(3, '0'), 'jat1'),
  );

const asking = (round: Round) => {
  if (round.phase !== 'asking') {
    throw new Error(`The round is ${round.phase}, not asking`);
  }
  return round;
};

describe('isPlayable', () => {
  it.each([
    ['啞仔', 'aa2 zai2'],
    ['一二三四五六七八', 'jat1 ji6 saam1 sei3 ng5 luk6 cat1 baat3'],
  ])('should allow %o', (text, jyutping) => {
    expect(isPlayable(createPhrase(text, jyutping))).toBe(true);
  });

  it.each([
    [
      '一二三四五六七八九',
      'jat1 ji6 saam1 sei3 ng5 luk6 cat1 baat3 gau2',
      'too long for the board',
    ],
    ['啞仔，', 'aa2 zai2', 'a character that is not Chinese'],
    ['OK仔', 'zai2', 'a character that is not Chinese'],
  ])('should not allow %o: %s', (text, jyutping) => {
    expect(isPlayable(createPhrase(text, jyutping))).toBe(false);
  });
});

describe('startRound', () => {
  it('should ask about 10 different phrases, from the first', () => {
    for (let i = 0; i < 50; i++) {
      const round = asking(startRound(createPhrases(30)));
      const texts = round.phrases.map(({ text }) => text);

      expect(texts).toHaveLength(10);
      expect(new Set(texts).size).toBe(10);
      expect(round).toMatchObject({
        phrase: round.phrases[0],
        number: 1,
        total: 10,
        score: 0,
        streak: 0,
        syllables: [{ typed: '', problem: 'empty' }],
        current: 0,
        canSubmit: false,
      });
    }
  });

  it('should pick by the random numbers it is given', () => {
    const round = asking(startRound(createPhrases(30), () => 0.999));

    expect(round.phrases.map(({ text }) => text)).toEqual([
      '030',
      '029',
      '028',
      '027',
      '026',
      '025',
      '024',
      '023',
      '022',
      '021',
    ]);
  });

  it('should ask about every phrase when there are fewer than 10', () => {
    const round = asking(startRound(createPhrases(6)));

    expect(round.phrases.map(({ text }) => text).toSorted()).toEqual([
      '001',
      '002',
      '003',
      '004',
      '005',
      '006',
    ]);
    expect(round.total).toBe(6);
  });
});

// A round of one phrase, 啞仔 aa2 zai2
const startOne = () => startRound([createPhrase('啞仔', 'aa2 zai2')]);

// What is typed under each character
const getTyped = (round: Round) =>
  asking(round).syllables.map(({ typed }) => typed);

describe('typeSyllables', () => {
  it('should start with nothing under any character, at the first', () => {
    expect(asking(startOne())).toMatchObject({
      syllables: [
        { typed: '', problem: 'empty' },
        { typed: '', problem: 'empty' },
      ],
      current: 0,
      canSubmit: false,
    });
  });

  it.each([
    ['aa2', ['aa2', '']],
    ['aa2 zai2', ['aa2', 'zai2']],
    ['aa2zai2', ['aa2', 'zai2']],
    ['  AA2   Zai2 ', ['aa2', 'zai2']],
    ['aa2 za', ['aa2', 'za']],
    ['aa zai2', ['aa', 'zai2']],
    ['aa7zai2', ['aa7zai2', '']], // Tone 7 does not end a syllable
    ['1234', ['1234', '']], // Nor does a tone with no letters before it
    ['ａａ２　ｚａｉ２', ['aa2', 'zai2']], // Full width, from a Chinese input method
    ['aa2 zai2 jat1', ['aa2', 'zai2']], // Nothing beyond the last character
    ['', ['', '']],
  ])('should put %o under the characters from the first', (text, syllables) => {
    expect(getTyped(typeSyllables(startOne(), 0, text))).toEqual(syllables);
  });

  it('should put a syllable under its own character, and replace what was there', () => {
    const typed = typeSyllables(startOne(), 0, 'aa2 zai2');

    expect(getTyped(typeSyllables(typed, 1, 'za'))).toEqual(['aa2', 'za']);
    expect(getTyped(typeSyllables(typed, 0, ''))).toEqual(['', 'zai2']);
  });

  it.each([
    ['aa2', null],
    ['zeoi2', null], // Not a syllable of Cantonese, but spelt as one
    ['', 'empty'],
    ['za', 'noTone'],
    ['aaaaaaaa', 'tooLong'],
    ['aa7', 'badTone'],
    ['aa0', 'badTone'],
    ['2', 'noLetters'],
    ['1234', 'noLetters'],
    ['aaaaaaaa1', 'tooLong'], // Longer than a reading of an entry may be
    ['dddddddd5', 'tooLong'],
    ['a-a2', 'notLetters'],
    ['aé2', 'notLetters'],
  ])('should find what keeps %o from being a syllable: %s', (text, problem) => {
    expect(asking(typeSyllables(startOne(), 0, text)).syllables[0]).toEqual({
      typed: text,
      problem,
    });
  });
});

describe('shownProblems', () => {
  const typeFirst = (text: string) => typeSyllables(startOne(), 0, text);

  it('should show nothing while each syllable may still be finished', () => {
    expect(shownProblems(typeFirst(''))).toEqual([null, null]);
    expect(shownProblems(typeFirst('aa'))).toEqual([null, null]);
  });

  it.each(['aa7', 'aaaaaaaa', '1', 'a-'])(
    'should show at once what typing more cannot fix, such as %o',
    (text) => {
      const [problem] = asking(typeFirst(text)).syllables.map(
        ({ problem }) => problem,
      );
      expect(shownProblems(typeFirst(text))).toEqual([problem, null]);
    },
  );

  it('should show every problem once the reader tries to submit', () => {
    expect(shownProblems(submit(typeFirst('aa')))).toEqual(['noTone', 'empty']);
  });

  it('should show a problem fixed no more', () => {
    const tried = submit(typeFirst('aa'));

    expect(shownProblems(typeSyllables(tried, 0, 'aa2'))).toEqual([
      null,
      'empty',
    ]);
  });

  it('should show nothing once answered', () => {
    expect(shownProblems(submit(typeFirst('aa2 zai2')))).toEqual([]);
  });
});

describe('current', () => {
  it.each([
    ['aa2', 1, 'a complete syllable moves on'],
    ['aa', 0, 'an incomplete one does not'],
    ['aa ', 1, 'unless a space ends it'],
    [' ', 0, 'a space alone does not'],
    ['aa2 zai2', 1, 'nor past the last character'],
    ['aa2 za', 1, 'the last syllable typed is the one being typed'],
  ])('should be %i after %o: %s', (text, current) => {
    expect(asking(typeSyllables(startOne(), 0, text)).current).toBe(current);
  });

  it('should move to a character the reader picks', () => {
    expect(asking(moveTo(startOne(), 1)).current).toBe(1);
  });
});

describe('canSubmit', () => {
  it.each(['aa2 zai2', 'aa2zai2', 'AA2 ZAI2', 'zeoi2 zai2', 'aa1 zai6'])(
    'should allow %o, a syllable with a tone for each character',
    (text) => {
      expect(asking(typeSyllables(startOne(), 0, text)).canSubmit).toBe(true);
    },
  );

  it.each([
    ['', 'nothing'],
    ['aa2', 'too few syllables'],
    ['aa2 zai', 'no tone'],
    ['aa7 zai2', 'tone 7'],
    ['aa0 zai2', 'tone 0'],
    ['2 zai2', 'a tone alone'],
    ['a-a2 zai2', 'a sign that is no letter'],
  ])('should not allow %o: %s', (text) => {
    expect(asking(typeSyllables(startOne(), 0, text)).canSubmit).toBe(false);
  });
});

const answer = (round: Round, text: string) =>
  submit(typeSyllables(round, 0, text));

describe('submit', () => {
  it('should mark every syllable right when the reading is right', () => {
    expect(answer(startOne(), 'AA2zai2')).toMatchObject({
      phase: 'answered',
      isRight: true,
      marks: [
        { typed: 'aa2', expected: 'aa2', isRight: true },
        { typed: 'zai2', expected: 'zai2', isRight: true },
      ],
      answeredCount: 1,
      score: 1,
      streak: 1,
    });
  });

  it.each([
    ['aa3 zai2', 'the wrong tone'],
    ['ngaa2 zai2', 'another spelling'],
    ['zeoi2 zai2', 'a syllable that does not exist'],
  ])('should mark only the first syllable wrong for %o: %s', (input) => {
    const [first] = input.toLowerCase().split(' ');

    expect(answer(startOne(), input)).toMatchObject({
      phase: 'answered',
      isRight: false,
      marks: [
        { typed: first, expected: 'aa2', isRight: false },
        { typed: 'zai2', expected: 'zai2', isRight: true },
      ],
      answeredCount: 1,
      score: 0,
      streak: 0,
    });
  });

  // A slip that is not a spelling, such as a missing tone, does not use up
  // the try
  it('should not grade an answer until it can be submitted, but point at its first problem', () => {
    const round = moveTo(typeSyllables(startOne(), 0, 'aa2 zai'), 0);

    expect(submit(round)).toMatchObject({
      phase: 'asking',
      syllables: [
        { typed: 'aa2', problem: null },
        { typed: 'zai', problem: 'noTone' },
      ],
      current: 1,
      answeredCount: 0,
    });
  });

  it('should allow one try only', () => {
    const answered = answer(startOne(), 'aa3 zai2');

    expect(typeSyllables(answered, 0, 'aa2 zai2')).toBe(answered);
    expect(moveTo(answered, 1)).toBe(answered);
    expect(submit(answered)).toBe(answered);
  });
});

describe('revealAnswer', () => {
  it('should show the reading with nothing typed, as a wrong answer', () => {
    const round = asking(startRound(createPhrases(10)));
    const right = moveOn(submit(typeSyllables(round, 0, 'jat1')));

    expect(revealAnswer(right)).toMatchObject({
      phase: 'answered',
      isRight: false,
      marks: [{ typed: '', expected: 'jat1', isRight: false }],
      answeredCount: 2,
      score: 1,
      streak: 0,
    });
  });

  it('should grade what is typed, even an answer that is not ready', () => {
    expect(revealAnswer(typeSyllables(startOne(), 0, 'aa2 za'))).toMatchObject({
      phase: 'answered',
      isRight: false,
      marks: [
        { typed: 'aa2', expected: 'aa2', isRight: true },
        { typed: 'za', expected: 'zai2', isRight: false },
      ],
    });
  });

  it('should do nothing once answered', () => {
    const answered = submit(typeSyllables(startOne(), 0, 'aa3 zai2'));

    expect(revealAnswer(answered)).toBe(answered);
  });
});

// Plays a round of phrases read jat1, answering in turn as many as there are
// answers, true for right ones
const play = (answers: boolean[], total = answers.length) =>
  answers.reduce<Round>(
    (round, isRight) => moveOn(answer(round, isRight ? 'jat1' : 'jat2')),
    startRound(createPhrases(total)),
  );

describe('moveOn', () => {
  it('should ask the next phrase, with nothing typed', () => {
    const round = asking(startRound(createPhrases(10)));
    const next = moveOn(answer(round, 'jat1'));

    expect(next).toMatchObject({
      phase: 'asking',
      phrase: round.phrases[1],
      number: 2,
      answeredCount: 1,
      score: 1,
      syllables: [{ typed: '', problem: 'empty' }],
      current: 0,
      canSubmit: false,
    });
  });

  it('should not move on before an answer', () => {
    const round = startRound(createPhrases(10));

    expect(moveOn(round)).toBe(round);
  });

  it('should count right answers in a row, from 0 after a wrong one', () => {
    const answers = [true, true, false, true];
    const streaks = answers.map(
      (_, index) => asking(play(answers.slice(0, index + 1), 10)).streak,
    );

    expect(streaks).toEqual([1, 2, 0, 1]);
  });

  it('should say which question is the last', () => {
    expect(asking(play([], 10)).isLast).toBe(false);
    expect(asking(play(Array(8).fill(true), 10)).isLast).toBe(false);
    expect(asking(play(Array(9).fill(true), 10)).isLast).toBe(true);
  });
});

describe('the end of a round', () => {
  it.each([
    [10, '粵拼大師！', true],
    [9, '好掂！', true],
    [8, '好掂！', true],
    [7, '唔錯，繼續練！', false],
    [5, '唔錯，繼續練！', false],
    [4, '慢慢嚟，睇下對照表！', false],
    [0, '慢慢嚟，睇下對照表！', false],
  ])(
    'should score %i out of 10 with %o, and confetti: %s',
    (score, message, isCelebrated) => {
      const answers = Array.from({ length: 10 }, (_, index) => index < score);

      expect(play(answers)).toEqual({
        phase: 'finished',
        score,
        total: 10,
        message,
        isCelebrated,
      });
    },
  );

  it('should not move on from the end', () => {
    const round = play(Array(10).fill(true));

    expect(moveOn(round)).toBe(round);
    expect(submit(typeSyllables(round, 0, 'jat1'))).toBe(round);
  });
});
