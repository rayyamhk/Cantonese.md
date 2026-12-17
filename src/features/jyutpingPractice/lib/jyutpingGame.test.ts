import { describe, expect, it } from 'vitest';
import {
  getScoreMessage,
  isPlayable,
  moveOn,
  startRound,
  moveTo,
  revealAnswer,
  shownProblems,
  deleteLetters,
  submit,
  typePiece,
  typeSyllables,
  type Phrase,
  type Round,
} from './jyutpingGame';

const createPhrase = (text: string, jyutping: string): Phrase => ({
  text,
  jyutping,
  source: { fileName: text },
});

// Phrases named 001, 002, ..., each read as one syllable
const createPhrases = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    createPhrase(String(index + 1).padStart(3, '0'), 'jat1'),
  );

// What the reader has typed, while asking
const askingOf = (round: Round) => {
  if (round.phase !== 'asking') {
    throw new Error(`The round is ${round.phase}, not asking`);
  }
  return round.asking;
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

// A round of one phrase, 啞仔 aa2 zai2
const startOne = () => startRound([createPhrase('啞仔', 'aa2 zai2')]);

// What is typed under each character
const getTyped = (round: Round) =>
  askingOf(round).syllables.map(({ typed }) => typed);

describe('typeSyllables', () => {
  it('should start with nothing under any character, at the first', () => {
    expect(startOne()).toMatchObject({
      phase: 'asking',
      question: { text: '啞仔' },
      asking: {
        syllables: [
          { typed: '', problem: 'empty' },
          { typed: '', problem: 'empty' },
        ],
        current: 0,
        canSubmit: false,
      },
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
    // As those who learnt nine tones number the ones on -p, -t and -k
    ['jat7', 'stopTone'],
    ['baat8', 'stopTone'],
    ['jap9', 'stopTone'],
    ['luk9', 'stopTone'],
    ['jat0', 'badTone'],
    ['jat78', 'badTone'],
    ['saam9', 'badTone'],
    ['2', 'noLetters'],
    ['1234', 'noLetters'],
    ['aaaaaaaa1', 'tooLong'], // Longer than a reading of an entry may be
    ['dddddddd5', 'tooLong'],
    ['a-a2', 'notLetters'],
    ['aé2', 'notLetters'],
  ])('should find what keeps %o from being a syllable: %s', (text, problem) => {
    expect(askingOf(typeSyllables(startOne(), 0, text)).syllables[0]).toEqual({
      typed: text,
      problem,
    });
  });
});

// From the assist keyboard, which types at the end of the current character
describe('typePiece', () => {
  it('should add a piece to what is typed under the current character, and move on once it ends a syllable', () => {
    const typed = typePiece(typePiece(startOne(), 'aa'), '2');

    expect(getTyped(typed)).toEqual(['aa2', '']);
    expect(askingOf(typed).current).toBe(1);
    expect(getTyped(typePiece(typed, 'z'))).toEqual(['aa2', 'z']);
  });

  it('should start the next syllable under the next character, replacing it, after a whole one', () => {
    const typed = moveTo(typeSyllables(startOne(), 0, 'aa2 zai2'), 0);
    const next = typePiece(typed, 'g');

    expect(getTyped(next)).toEqual(['aa2', 'g']);
    expect(askingOf(next).current).toBe(1);
  });

  it('should not add to a whole syllable under the last character', () => {
    const typed = typeSyllables(startOne(), 0, 'aa2 zai2');

    expect(getTyped(typePiece(typed, 'g'))).toEqual(['aa2', 'zai2']);
  });

  it('should leave an answered phrase as it is', () => {
    const answered = revealAnswer(startOne());

    expect(typePiece(answered, 'aa')).toBe(answered);
  });
});

describe('deleteLetters', () => {
  it('should remove letters from the end of what is typed under the current character', () => {
    const typed = moveTo(typeSyllables(startOne(), 0, 'aa2'), 0);

    expect(getTyped(deleteLetters(typed, 1))).toEqual(['aa', '']);
    expect(getTyped(deleteLetters(typed, 3))).toEqual(['', '']);
    expect(askingOf(deleteLetters(typed, 3)).current).toBe(0);
  });

  it('should go back to the character before, removing nothing, with none to remove', () => {
    const typed = typeSyllables(startOne(), 0, 'aa2');
    const back = deleteLetters(typed, 0);

    expect(getTyped(back)).toEqual(['aa2', '']);
    expect(askingOf(back).current).toBe(0);
    expect(deleteLetters(back, 0)).toBe(back);
  });

  it('should leave an answered phrase as it is', () => {
    const answered = revealAnswer(startOne());

    expect(deleteLetters(answered, 1)).toBe(answered);
  });
});

describe('shownProblems', () => {
  const typeFirst = (text: string) => typeSyllables(startOne(), 0, text);

  it('should show nothing while each syllable may still be finished', () => {
    expect(shownProblems(typeFirst(''))).toEqual([null, null]);
    expect(shownProblems(typeFirst('aa'))).toEqual([null, null]);
  });

  it.each(['aa7', 'jat7', 'aaaaaaaa', '1', 'a-'])(
    'should show at once what typing more cannot fix, such as %o',
    (text) => {
      const [problem] = askingOf(typeFirst(text)).syllables.map(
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
    expect(askingOf(typeSyllables(startOne(), 0, text)).current).toBe(current);
  });

  it('should move to a character the reader picks', () => {
    expect(askingOf(moveTo(startOne(), 1)).current).toBe(1);
  });
});

describe('canSubmit', () => {
  it.each(['aa2 zai2', 'aa2zai2', 'AA2 ZAI2', 'zeoi2 zai2', 'aa1 zai6'])(
    'should allow %o, a syllable with a tone for each character',
    (text) => {
      expect(askingOf(typeSyllables(startOne(), 0, text)).canSubmit).toBe(true);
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
    expect(askingOf(typeSyllables(startOne(), 0, text)).canSubmit).toBe(false);
  });
});

const answer = (round: Round, text: string) =>
  submit(typeSyllables(round, 0, text));

describe('submit', () => {
  it('should mark every syllable right when the reading is right', () => {
    expect(answer(startOne(), 'AA2zai2')).toMatchObject({
      phase: 'answered',
      isRight: true,
      answered: {
        marks: [
          { typed: 'aa2', expected: 'aa2', isRight: true },
          { typed: 'zai2', expected: 'zai2', isRight: true },
        ],
      },
      progress: { score: 1 },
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
      answered: {
        marks: [
          { typed: first, expected: 'aa2', isRight: false },
          { typed: 'zai2', expected: 'zai2', isRight: true },
        ],
      },
      progress: { score: 0 },
    });
  });

  // A slip that is not a spelling, such as a missing tone, does not use up
  // the try
  it('should not grade an answer until it can be submitted, but point at its first problem', () => {
    const round = moveTo(typeSyllables(startOne(), 0, 'aa2 zai'), 0);

    expect(submit(round)).toMatchObject({
      phase: 'asking',
      asking: {
        syllables: [
          { typed: 'aa2', problem: null },
          { typed: 'zai', problem: 'noTone' },
        ],
        current: 1,
      },
      progress: { answeredCount: 0 },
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
    const round = startRound(createPhrases(10));
    const right = moveOn(submit(typeSyllables(round, 0, 'jat1')));

    expect(revealAnswer(right)).toMatchObject({
      phase: 'answered',
      isRight: false,
      answered: { marks: [{ typed: '', expected: 'jat1', isRight: false }] },
      progress: { answeredCount: 2, score: 1, streak: 0 },
    });
  });

  it('should grade what is typed, even an answer that is not ready', () => {
    expect(revealAnswer(typeSyllables(startOne(), 0, 'aa2 za'))).toMatchObject({
      phase: 'answered',
      isRight: false,
      answered: {
        marks: [
          { typed: 'aa2', expected: 'aa2', isRight: true },
          { typed: 'za', expected: 'zai2', isRight: false },
        ],
      },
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
    // Picking the first phrase left asks them in order
    const round = startRound(createPhrases(10), () => 0);
    const next = moveOn(answer(round, 'jat1'));

    expect(next).toMatchObject({
      phase: 'asking',
      question: { text: '002' },
      asking: {
        syllables: [{ typed: '', problem: 'empty' }],
        current: 0,
        canSubmit: false,
      },
    });
  });
});

describe('getScoreMessage', () => {
  it.each([
    [10, '粵拼大師！'],
    [9, '好掂！'],
    [8, '好掂！'],
    [7, '唔錯，繼續練！'],
    [5, '唔錯，繼續練！'],
    [4, '拼啱咗 30 個字，好開始！'],
    [0, '拼啱咗 30 個字，好開始！'],
  ])('should praise a score of %i out of 10 with %o', (score, message) => {
    expect(getScoreMessage(score, 10, 30)).toBe(message);
  });

  it('should point to the reference with no syllable right', () => {
    expect(getScoreMessage(0, 10, 0)).toBe('慢慢嚟，睇下對照表！');
  });
});

describe('the right syllables of a round', () => {
  it('should count those of every answer, in wrong phrases too', () => {
    const phrases = ['啞仔', '啞仔', '啞仔', '啞仔'].map((text) =>
      createPhrase(text, 'aa2 zai2'),
    );
    const answers = [
      submit, // Both right
      revealAnswer, // One typed, and right
      submit, // One right
      revealAnswer, // Nothing typed
    ];
    const typed = ['aa2 zai2', 'aa2', 'aa3 zai2', ''];
    const counts: number[] = [];

    const end = answers.reduce<Round>((round, answer, index) => {
      expect(round.rightSyllables).toBe(counts.at(-1) ?? 0);
      const answered = answer(typeSyllables(round, 0, typed[index]!));
      counts.push(answered.rightSyllables);
      return moveOn(answered);
    }, startRound(phrases));

    expect(counts).toEqual([2, 3, 4, 4]);
    expect(end).toMatchObject({ phase: 'finished', rightSyllables: 4 });
  });
});

describe('the end of a round', () => {
  it('should take no answer once the round is over', () => {
    const round = play(Array(10).fill(true));

    expect(submit(typeSyllables(round, 0, 'jat1'))).toBe(round);
    expect(revealAnswer(round)).toBe(round);
  });
});
