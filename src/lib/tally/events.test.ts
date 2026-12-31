import { describe, expect, it } from 'vitest';
import { isTallyEvent, type TallyEvent } from './events';

const today = '2027-01-04';

const ladderEnded = {
  event: 'ladder-ended',
  fields: {
    day: today,
    question: '行 hong4 → 節 zit3',
    par: 4,
    steps: 6,
    result: 'solved',
  },
} satisfies TallyEvent;

const jyutdleEnded = {
  event: 'jyutdle-ended',
  fields: { day: today, question: '嘅 ge3', guesses: 3, result: 'failed' },
} satisfies TallyEvent;

const withField = (name: string, value: unknown) => ({
  ...jyutdleEnded,
  fields: { ...jyutdleEnded.fields, [name]: value },
});

describe('the event list', () => {
  it.each<TallyEvent>([
    {
      event: 'ladder-started',
      fields: {
        day: today,
        question: '行 hong4 → 節 zit3',
        par: 4,
        reader: 'new',
      },
    },
    ladderEnded,
    {
      event: 'jyutdle-started',
      fields: { day: today, question: '嘅 ge3', reader: 'returning' },
    },
    jyutdleEnded,
  ])('should accept $event', (event) => {
    expect(isTallyEvent(event, today)).toBe(true);
  });

  // `pnpm typecheck` fails where one of these is no mistake
  it('should have a type that refuses what the list does not have', () => {
    const { day, question } = jyutdleEnded.fields;
    const wrong: TallyEvent[] = [
      // @ts-expect-error An event that is not on the list
      { event: 'practice-ended', fields: {} },
      {
        event: 'jyutdle-started',
        // @ts-expect-error A field of another event
        fields: { day, question, reader: 'new', guesses: 3 },
      },
      {
        event: 'jyutdle-started',
        // @ts-expect-error A value that the field may not take
        fields: { day, question, reader: 'old' },
      },
    ];
    expect(wrong.filter((event) => isTallyEvent(event, today))).toEqual([]);

    // @ts-expect-error A field is missing, which only the Function accepts
    const incomplete: TallyEvent = { event: 'jyutdle-ended', fields: { day } };
    expect(isTallyEvent(incomplete, today)).toBe(true);
  });

  it.each([
    ['nothing', null],
    ['a text', 'jyutdle-ended'],
    ['a list', [jyutdleEnded]],
    ['no event', { fields: {} }],
    ['an event that every object has', { event: 'toString', fields: {} }],
    ['an event in a list', { ...jyutdleEnded, event: ['jyutdle-ended'] }],
    ['no fields', { event: 'jyutdle-ended' }],
    ['fields that are nothing', { event: 'jyutdle-ended', fields: null }],
    ['fields in a list', { event: 'jyutdle-ended', fields: [] }],
    ['a field that every object has', withField('constructor', 'x')],
    ['a field for who', withField('reader', 'new')],
  ])('should refuse %s', (_, value) => {
    expect(isTallyEvent(value, today)).toBe(false);
  });

  // A page opened before a deploy may not know a new field
  it('should accept an event that lacks a field', () => {
    expect(isTallyEvent({ event: 'jyutdle-ended', fields: {} }, today)).toBe(
      true,
    );
  });

  it.each([
    ['2027-01-02', false],
    ['2027-01-03', true],
    ['2027-01-05', true],
    ['2027-01-06', false],
    ['2027-1-4', false],
    ['today', false],
    [20270104, false],
    [null, false],
  ])('should tell the day %j as %s', (day, expected) => {
    expect(isTallyEvent(withField('day', day), today)).toBe(expected);
  });

  it.each([
    [0, true],
    [999, true],
    [1000, false],
    [-1, false],
    [1.5, false],
    ['3', false],
    [null, false],
  ])('should tell the number %j as %s', (guesses, expected) => {
    expect(isTallyEvent(withField('guesses', guesses), today)).toBe(expected);
  });

  it.each([
    ['嘅 ge3', true],
    ['𨋢 lip1', true],
    ['行 hong4 → 節 zit3', true],
    ['行 hong4 → 節 zit3 → 嘅 ge3', false],
    ['行 hong4 節 zit3', false],
    ['嘅嘅 ge3', false],
    ['a ge3', false],
    ['嘅 ge7', false],
    ['嘅 ge', false],
    ['嘅 gwaangg3', false],
    ['嘅 ge3\n', false],
    ['me@example.com', false],
    ['', false],
    [['嘅 ge3'], false],
  ])('should tell the question %j as %s', (question, expected) => {
    expect(isTallyEvent(withField('question', question), today)).toBe(expected);
  });

  it.each(['won', '', null, 0, ['solved']])(
    'should refuse the result %j, which is not in its list',
    (result) => {
      expect(isTallyEvent(withField('result', result), today)).toBe(false);
    },
  );
});
