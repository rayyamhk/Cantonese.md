import { describe, expect, it } from 'vitest';
import { explainSyllable } from '@/features/jyutping/lib/commonMistakes';
import { lessons, startWarmUp, teachingOf, type Lesson } from './warmUp';

const { easy, medium, hard } = lessons;

// The phrases a warm-up asks about, in order
const ask = (random?: () => number) => {
  const round = startWarmUp(random);
  if (round.phase !== 'asking') {
    throw new Error('A warm-up starts by asking');
  }
  return round.questions;
};

const lessonOf = (character: string, from: Lesson[]) =>
  from.find(({ surnames }) =>
    surnames.some((surname) => surname.character === character),
  );

const surnamesOf = (from: Lesson[]) => from.flatMap(({ surnames }) => surnames);

const isSpeltTheSame = ({
  spelling,
  syllable,
}: {
  spelling: string;
  syllable: string;
}) => spelling.toLowerCase() === syllable.slice(0, -1);

describe('startWarmUp', () => {
  it('should ask 3 easy questions, 4 medium and 3 hard, each of another lesson', () => {
    for (let i = 0; i < 200; i++) {
      const asked = ask().map(({ text }) => text);

      expect(asked).toHaveLength(10);
      const taught = [
        ...asked.slice(0, 3).map((character) => lessonOf(character, easy)),
        ...asked.slice(3, 7).map((character) => lessonOf(character, medium)),
        ...asked.slice(7).map((character) => lessonOf(character, hard)),
      ];
      expect(taught).not.toContain(undefined);
      expect(new Set(taught).size).toBe(10);
    }
  });

  it('should ask every surname at some time, with its reading', () => {
    const asked = new Map(
      Array.from({ length: 1000 }).flatMap(() =>
        ask().map(({ text, jyutping }) => [text, jyutping] as const),
      ),
    );

    expect(Object.fromEntries(asked)).toEqual(
      Object.fromEntries(
        surnamesOf([...easy, ...medium, ...hard]).map(
          ({ character, syllable }) => [character, syllable],
        ),
      ),
    );
  });

  it('should pick by the random numbers it is given', () => {
    expect(ask(() => 0).map(({ text }) => text)).toEqual(
      [...easy.slice(0, 3), ...medium.slice(0, 4), ...hard.slice(0, 3)].map(
        ({ surnames }) => surnames[0]!.character,
      ),
    );
  });
});

describe('the lessons', () => {
  it('should have each surname once', () => {
    const characters = surnamesOf([...easy, ...medium, ...hard]).map(
      ({ character }) => character,
    );

    expect(new Set(characters).size).toBe(characters.length);
  });

  it('should have an easy lesson for each tone, of surnames spelt the same', () => {
    expect(
      easy.map(({ surnames }) => [
        ...new Set(surnames.map(({ syllable }) => syllable.at(-1))),
      ]),
    ).toEqual([['1'], ['2'], ['3'], ['4'], ['5'], ['6']]);
    expect(surnamesOf(easy).filter((it) => !isSpeltTheSame(it))).toEqual([]);
  });

  it('should tell the tone of an easy surname only once answered', () => {
    easy.forEach(({ tip, takeaway }, index) => {
      expect(takeaway).toContain(`第 ${index + 1} 聲`);
      expect(tip).not.toMatch(/\d/);
    });
  });

  // So that a reader who types the spelling they know is told what to change
  it.each(
    surnamesOf([...medium, ...hard]).map(
      (surname) => [surname.character, surname] as const,
    ),
  )('should explain 「%s」 typed as it is usually spelt', (_, surname) => {
    const { spelling, syllable } = surname;
    const typed = `${spelling.toLowerCase()}${syllable.at(-1)}`;

    expect(explainSyllable(typed, syllable)).not.toEqual({
      letters: [],
      tone: undefined,
    });
  });
});

// A lesson in the words of the rules says what the rules tell a reader who
// types each of its surnames as it is usually spelt
describe.each(
  [...medium, ...hard]
    .filter((lesson) => lesson.rules)
    .map((lesson) => [lesson.takeaway, lesson] as const),
)('the lesson %s', (_, { tip, takeaway, surnames, rules = [] }) => {
  it('should say what its rules say', () => {
    expect(rules).not.toEqual([]);
    expect(tip).toBe(rules.join(''));
    expect(takeaway).toBe(rules.join(''));
  });

  it.each(surnames.map((surname) => [surname.character, surname] as const))(
    'should be what the rules say of 「%s」',
    (_, { spelling, syllable }) => {
      const typed = `${spelling.toLowerCase()}${syllable.at(-1)}`;
      const { letters } = explainSyllable(typed, syllable);

      expect(letters).not.toEqual([]);
      for (const { explanation } of letters) {
        expect(rules).toContain(explanation);
      }
    },
  );
});

// A lesson in the words of the rules whose surnames need other changes too,
// such as 徐 Tsui ceoi4, so its rules are not all that its surnames are told
describe.each(
  ['許', '孫'].map((character) => {
    const lesson = lessonOf(character, hard)!;
    return [lesson.tip, lesson] as const;
  }),
)('the lesson %s', (_, { tip, surnames }) => {
  const toldOf = ({ spelling, syllable }: Lesson['surnames'][number]) =>
    explainSyllable(`${spelling.toLowerCase()}${syllable.at(-1)}`, syllable)
      .letters.map(({ explanation }) => explanation)
      .filter((explanation) => tip.includes(explanation));

  it.each(surnames.map((surname) => [surname.character, surname] as const))(
    'should say what the rules say of 「%s」',
    (_, surname) => {
      expect(toldOf(surname)).not.toEqual([]);
    },
  );

  it('should say nothing that the rules tell none of its surnames', () => {
    const told = [...new Set(surnames.flatMap(toldOf))].sort(
      (a, b) => tip.indexOf(a) - tip.indexOf(b),
    );

    expect(told.join('')).toBe(tip);
  });
});

describe('teachingOf', () => {
  it('should give the usual spelling, the lesson and other surnames of it', () => {
    expect(teachingOf({ text: '陳', jyutping: 'can4' })).toEqual({
      spelling: 'Chan',
      tip: '粵拼冇 ch 同 ts：噴氣寫 c，唔噴氣寫 z。',
      takeaway: '粵拼冇 ch 同 ts：噴氣寫 c，唔噴氣寫 z。',
      others: '趙 ziu6、蔡 coi3、謝 ze6',
    });
  });

  it('should give what others there are when the lesson has few', () => {
    expect(teachingOf({ text: '孔', jyutping: 'hung2' }).others).toBe(
      '冼 sin2',
    );
  });
});
