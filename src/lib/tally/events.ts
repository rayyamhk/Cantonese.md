// Every event the site may log, with its fields and the values each may take.
// Nothing else can be logged: the browser gets its types from this list, and
// the Function checks what it is sent against it.
//
// Don't rename an event or change what a value means, as old and new counts
// would mix: add another. The Function bundles this file without packages, so
// import only relative paths.

import { countDays, isDay } from '../hongKongDay';

// One of the values listed, or what has one of the forms below
type FieldKind = readonly string[] | 'day' | 'number' | 'question';

export const tallyEvents = {
  'ladder-started': {
    day: 'day',
    question: 'question', // The day's, such as 行 hong4 → 節 zit3
    par: 'number', // The fewest steps the day's ladder takes
    reader: ['new', 'returning'],
  },
  'ladder-ended': {
    day: 'day',
    question: 'question',
    par: 'number',
    steps: 'number', // Taken by the reader
    result: ['solved', 'failed'], // Failed is 睇答案
  },
  'jyutdle-started': {
    day: 'day',
    question: 'question', // The day's, such as 嘅 ge3
    reader: ['new', 'returning'],
  },
  'jyutdle-ended': {
    day: 'day',
    question: 'question',
    guesses: 'number',
    result: ['solved', 'failed'],
  },
} as const satisfies Record<string, Record<string, FieldKind>>;

export type EventName = keyof typeof tallyEvents;

type FieldValue<Kind> = Kind extends readonly (infer Value)[]
  ? Value
  : Kind extends 'number'
    ? number
    : string;

type EventFields<Name extends EventName> = {
  -readonly [Field in keyof (typeof tallyEvents)[Name]]: FieldValue<
    (typeof tallyEvents)[Name][Field]
  >;
};

export type TallyEvent = {
  [Name in EventName]: { event: Name; fields: EventFields<Name> };
}[EventName];

// A character with its syllable, or a ladder's start and target. It checks the
// form only, and not with lib/jyutpingFormat.ts, which imports a package.
const QUESTION =
  /^\p{Script=Han} [a-z]{1,6}[1-6]( → \p{Script=Han} [a-z]{1,6}[1-6])?$/u;

const isOfKind = (value: unknown, kind: FieldKind, today: string) => {
  switch (kind) {
    case 'day':
      // Around midnight, or with a clock that is wrong, a reader may be on the
      // day before or after
      return (
        typeof value === 'string' &&
        isDay(value) &&
        Math.abs(countDays(today, value)) <= 1
      );
    case 'number':
      return (
        Number.isInteger(value) && Number(value) >= 0 && Number(value) < 1000
      );
    case 'question':
      return typeof value === 'string' && QUESTION.test(value);
    default:
      return kind.some((allowed) => allowed === value);
  }
};

export const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// Whether something sent is an event on the list, given today in Hong Kong. A
// field may be missing, as a page opened before a deploy may not know it.
export const isTallyEvent = (
  value: unknown,
  today: string,
): value is { event: EventName; fields: Record<string, unknown> } => {
  if (!isObject(value) || !isObject(value['fields'])) return false;

  const { event, fields } = value;
  if (typeof event !== 'string' || !Object.hasOwn(tallyEvents, event)) {
    return false;
  }

  const kinds: Record<string, FieldKind> = tallyEvents[event as EventName];
  return Object.entries(fields).every(
    ([name, field]) =>
      Object.hasOwn(kinds, name) && isOfKind(field, kinds[name]!, today),
  );
};
