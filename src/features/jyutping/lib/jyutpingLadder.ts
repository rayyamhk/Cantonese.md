// The rules of 粵拼字梯, a Jyutping ladder: from a start to a target, each step
// is a character that reads one part away from the syllable above it, where a
// part is the initial, the final or the tone. A ladder is plain data that each
// move turns into the next. The readings and phrases come in as arguments.

import { sample } from '@/lib/sample';
import type { AcceptedReadings } from './acceptedReadings';
import type { CommonCharacters } from './commonCharacters';
import type { Phrase } from './jyutpingGame';

export type Part = 'initial' | 'final' | 'tone';

const PARTS: Part[] = ['initial', 'final', 'tone'];

// No initial is the empty string, as in 愛 oi3
type Parts = Record<Part, string>;

// The initials of LSHK's scheme, the two-letter ones first, so that gw is not g
const INITIALS = [
  ...['ng', 'gw', 'kw'],
  ...['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'w', 'z', 'c'],
  ...['s', 'j'],
];

// A syllable well formed as accepted readings are, such as maau1
export const splitSyllable = (syllable: string): Parts => {
  const tone = syllable.slice(-1);
  const letters = syllable.slice(0, -1);
  // A syllabic m or ng, as in 唔 m4 and 吳 ng4, is a final with no initial
  if (letters === 'm' || letters === 'ng') {
    return { initial: '', final: letters, tone };
  }
  const initial =
    INITIALS.find(
      (initial) => letters.startsWith(initial) && letters !== initial,
    ) ?? '';
  return { initial, final: letters.slice(initial.length), tone };
};

const joinParts = ({ initial, final, tone }: Parts) => initial + final + tone;

// The one part that differs between two syllables
export type Change = { part: Part; from: string; to: string };

// What changes from one syllable to another, when exactly one part does
export const findChange = (from: string, to: string): Change | undefined => {
  const before = splitSyllable(from);
  const after = splitSyllable(to);
  const changed = PARTS.filter((part) => before[part] !== after[part]);
  const [part] = changed;
  return changed.length === 1 && part
    ? { part, from: before[part], to: after[part] }
    : undefined;
};

// A character with one of its readings: the start, the target, or a step of
// a route
export type Rung = { character: string; syllable: string };

// A rung one part from the syllable above it: a character the reader typed,
// with that reading, or the target, which the game adds last
export type Step = Rung & { change: Change };

// What a 懶音 form changes in the reading: an initial, such as n to l, where
// no initial is the empty string, a syllabic ng to m, or an ending, such as -k
// to -t
export type LazySound = { from: string; to: string };

const ENDINGS = [
  ['ng', 'n'],
  ['n', 'ng'],
  ['k', 't'],
  ['t', 'k'],
] as const;

// The ways To, McLeod and Cheung (2015) found speakers in Hong Kong change a
// reading
const findLazyForms = (reading: string) => {
  const parts = splitSyllable(reading);
  const { initial, final } = parts;
  const forms: { form: string; sound: LazySound }[] = [];
  const add = (changed: Partial<Parts>, from: string, to: string) =>
    forms.push({
      form: joinParts({ ...parts, ...changed }),
      sound: { from, to },
    });
  const isSyllabic = initial === '' && (final === 'm' || final === 'ng');

  if (initial === 'n') {
    add({ initial: 'l' }, 'n', 'l');
  }
  if (initial === 'ng') {
    add({ initial: '' }, 'ng', '');
  }
  if (initial === '' && !isSyllabic) {
    add({ initial: 'ng' }, '', 'ng');
  }
  if ((initial === 'gw' || initial === 'kw') && final.startsWith('o')) {
    add({ initial: initial.slice(0, 1) }, initial, initial.slice(0, 1));
  }
  if (isSyllabic && final === 'ng') {
    add({ final: 'm' }, 'ng', 'm');
  }
  if (!isSyllabic) {
    const ending = ENDINGS.find(
      ([from]) =>
        final.endsWith(from) &&
        final.length > from.length &&
        !(from === 'n' && final.endsWith('ng')),
    );
    if (ending) {
      const [from, to] = ending;
      add({ final: final.slice(0, -from.length) + to }, `-${from}`, `-${to}`);
    }
  }
  return forms;
};

// What the game makes of a typed character, in the order it checks
export type Judgement =
  | { result: 'notOneCharacter' }
  | { result: 'noReadings'; character: string }
  | { result: 'step'; step: Step }
  // Two or more readings fit, and the reader picks one
  | { result: 'choice'; steps: Step[] }
  // Only a 懶音 form of a reading would fit
  | {
      result: 'lazy';
      character: string;
      reading: string;
      form: string;
      sound: LazySound;
    }
  | { result: 'tooFar'; character: string; readings: string[] };

export type Ladder = {
  start: Rung;
  target: Rung;
  par: number; // The fewest steps it can be done in
  steps: Step[];
  hint: Part | null; // What 提示 named, until the next step or 撤回
  hasUsedHint: boolean;
  state: 'climbing' | 'done' | 'givenUp';
};

const lastSyllable = ({ steps, start }: Ladder) =>
  (steps.at(-1) ?? start).syllable;

const chineseCharacter = /^\p{Script=Han}$/u;

// Judges a character against the last syllable of the ladder. Only a step
// adds to the ladder, with takeStep.
export const judgeStep = (
  ladder: Ladder,
  readings: AcceptedReadings,
  typed: string,
): Judgement => {
  // As one code point, such as a compatibility ideograph as its unified one
  const character = typed.trim().normalize('NFC');
  if (!chineseCharacter.test(character)) {
    return { result: 'notOneCharacter' };
  }
  const own = Object.hasOwn(readings, character) ? readings[character] : [];
  if (!own || own.length === 0) {
    return { result: 'noReadings', character };
  }

  const last = lastSyllable(ladder);
  const steps = own.flatMap((syllable) => {
    const change = findChange(last, syllable);
    return change ? [{ character, syllable, change }] : [];
  });
  const [step] = steps;
  if (steps.length === 1 && step) {
    return { result: 'step', step };
  }
  if (steps.length > 1) {
    return { result: 'choice', steps };
  }

  for (const reading of own) {
    const lazy = findLazyForms(reading).find(
      ({ form }) => !own.includes(form) && findChange(last, form),
    );
    if (lazy) {
      return { result: 'lazy', character, reading, ...lazy };
    }
  }
  return { result: 'tooFar', character, readings: own };
};

// Adds a step. One part from the target, it adds the target too, which counts
// as a step, and the ladder is done: the target is already on the board, so
// that step would ask nothing of the reader. A step that is not one part from
// the last is not taken.
export const takeStep = (ladder: Ladder, step: Step): Ladder => {
  if (
    ladder.state !== 'climbing' ||
    !findChange(lastSyllable(ladder), step.syllable)
  ) {
    return ladder;
  }
  const { target } = ladder;
  const change = findChange(step.syllable, target.syllable);
  return {
    ...ladder,
    steps: change
      ? [...ladder.steps, step, { ...target, change }]
      : [...ladder.steps, step],
    hint: null,
    state: change ? 'done' : 'climbing',
  };
};

// 撤回: removes the last step, which costs nothing
export const undoStep = (ladder: Ladder): Ladder =>
  ladder.state === 'climbing' && ladder.steps.length > 0
    ? { ...ladder, steps: ladder.steps.slice(0, -1), hint: null }
    : ladder;

// 睇答案: ends the ladder, not done
export const giveUp = (ladder: Ladder): Ladder =>
  ladder.state === 'climbing' ? { ...ladder, state: 'givenUp' } : ladder;

// Every syllable that some character reads, the syllables one part from each,
// and how to show each one
export type LadderMap = {
  neighbours: Map<string, string[]>;
  // The one character the game shows each syllable with, from the phrases,
  // other text or the common characters. A syllable without one is hidden:
  // a reader may step onto it, but routes go round it.
  characters: Map<string, string>;
  // A character for each hidden syllable, for a route that has no other way
  hiddenCharacters: Map<string, string>;
  familiar: Set<string>; // The syllables that phrases or other text show
  rungs: Rung[]; // Where a ladder can start and end: one for each syllable
};

// Each character of a phrase with its syllable, where that is an accepted
// reading of the character
const phraseRungs = (readings: AcceptedReadings, phrases: Phrase[]) =>
  phrases.flatMap(({ text, jyutping }) => {
    const characters = [...text];
    const syllables = jyutping.split(' ');
    if (characters.length !== syllables.length) {
      return [];
    }
    return characters.flatMap((character, index) => {
      const syllable = syllables[index]!;
      return Object.hasOwn(readings, character) &&
        readings[character]?.includes(syllable)
        ? [{ character, syllable }]
        : [];
    });
  });

// The common ideographs, before those of the extensions, such as 㐀
const isCommonBlock = (character: string) => {
  const code = character.codePointAt(0)!;
  return code >= 0x4e00 && code <= 0x9fff;
};

// Each syllable with the character it is most often read with, of the given
// ones, the first on a tie
const mostCommonCharacters = (rungs: Rung[]) => {
  const counts = new Map<string, Map<string, number>>();
  for (const { character, syllable } of rungs) {
    const forSyllable = counts.get(syllable) ?? new Map<string, number>();
    forSyllable.set(character, (forSyllable.get(character) ?? 0) + 1);
    counts.set(syllable, forSyllable);
  }
  return new Map(
    [...counts].map(([syllable, forSyllable]) => [
      syllable,
      [...forSyllable].sort(([, a], [, b]) => b - a)[0]![0],
    ]),
  );
};

// Made once, when the readings and phrases have loaded. Other text the reader
// has seen, such as the explanations of idioms, gives familiar characters for
// syllables that no phrase shows, and the common characters for the rest that
// they can.
export const createLadderMap = (
  readings: AcceptedReadings,
  phrases: Phrase[],
  otherTexts: string[] = [],
  common: CommonCharacters = [],
): LadderMap => {
  const rungs = phraseRungs(readings, phrases);
  // Only a character with one reading, whose syllable a text can't mistake
  const otherRungs = otherTexts.flatMap((text) =>
    [...text].flatMap((character) => {
      const own = Object.hasOwn(readings, character) && readings[character];
      return own && own.length === 1 ? [{ character, syllable: own[0]! }] : [];
    }),
  );
  const characters = new Map([
    ...mostCommonCharacters(otherRungs),
    ...mostCommonCharacters(rungs),
  ]);
  const familiar = new Set(characters.keys());

  // Then a common character that reads the syllable first, of the earliest
  // year, then one that reads it after another reading
  for (const isFirstReading of [true, false]) {
    for (const character of common.flatMap((year) => [...year])) {
      const own = Object.hasOwn(readings, character) ? readings[character] : [];
      own?.forEach((syllable, index) => {
        if ((index === 0) === isFirstReading && !characters.has(syllable)) {
          characters.set(syllable, character);
        }
      });
    }
  }

  // The rest are hidden, each with a character of the list for a route with no
  // other way, one of the common block if it has one
  const hiddenCharacters = new Map<string, string>();
  for (const [character, own] of Object.entries(readings)) {
    for (const syllable of own) {
      const hidden = hiddenCharacters.get(syllable);
      if (
        !characters.has(syllable) &&
        (!hidden || (!isCommonBlock(hidden) && isCommonBlock(character)))
      ) {
        hiddenCharacters.set(syllable, character);
      }
    }
  }
  const syllables = [...characters.keys(), ...hiddenCharacters.keys()];

  // Syllables one part apart share all but one part, so group them by the
  // other two
  const groups = new Map<string, string[]>();
  for (const syllable of syllables) {
    const parts = splitSyllable(syllable);
    for (const part of PARTS) {
      const key = `${part}:${joinParts({ ...parts, [part]: '*' })}`;
      groups.set(key, [...(groups.get(key) ?? []), syllable]);
    }
  }
  const neighbours = new Map<string, string[]>();
  for (const syllable of syllables) {
    const parts = splitSyllable(syllable);
    neighbours.set(
      syllable,
      PARTS.flatMap(
        (part) =>
          groups.get(`${part}:${joinParts({ ...parts, [part]: '*' })}`) ?? [],
      ).filter((other) => other !== syllable),
    );
  }

  const seen = new Set<string>();
  return {
    neighbours,
    characters,
    hiddenCharacters,
    familiar,
    rungs: rungs.filter(({ syllable }) => {
      if (seen.has(syllable)) {
        return false;
      }
      seen.add(syllable);
      return true;
    }),
  };
};

// How many steps each syllable is from the given one, through those that may
// be passed
const findDistances = (
  map: LadderMap,
  from: string,
  mayPass: (syllable: string) => boolean = () => true,
) => {
  const distances = new Map([[from, 0]]);
  const queue = [from];
  for (const syllable of queue) {
    const distance = distances.get(syllable)! + 1;
    for (const next of map.neighbours.get(syllable) ?? []) {
      if (!distances.has(next) && mayPass(next)) {
        distances.set(next, distance);
        queue.push(next);
      }
    }
  }
  return distances;
};

// A shortest route from a syllable to the target through shown syllables,
// without the syllable and ending with the target. Of the shortest, it takes
// the one through the most familiar syllables. Only where shown syllables
// lead nowhere does it go through hidden ones.
const findRoute = (map: LadderMap, from: string, target: Rung): Rung[] => {
  const shownDistances = findDistances(
    map,
    target.syllable,
    (syllable) => map.characters.has(syllable) || syllable === from,
  );
  const [distances, characters] = shownDistances.has(from)
    ? [shownDistances, map.characters]
    : [
        findDistances(map, target.syllable),
        new Map([...map.characters, ...map.hiddenCharacters]),
      ];
  if (!distances.has(from)) {
    return [];
  }

  // How many familiar syllables the best route from each syllable passes
  const scores = new Map<string, number>();
  const nextOf = new Map<string, string>();
  const score = (syllable: string): number => {
    const known = scores.get(syllable);
    if (known !== undefined) {
      return known;
    }
    const distance = distances.get(syllable)!;
    let best = 0;
    for (const next of map.neighbours.get(syllable) ?? []) {
      if (distances.get(next) !== distance - 1) {
        continue;
      }
      const nextScore =
        score(next) +
        (next !== target.syllable && map.familiar.has(next) ? 1 : 0);
      if (!nextOf.has(syllable) || nextScore > best) {
        best = nextScore;
        nextOf.set(syllable, next);
      }
    }
    scores.set(syllable, best);
    return best;
  };
  score(from);

  const route: Rung[] = [];
  for (
    let syllable = nextOf.get(from);
    syllable !== undefined;
    syllable = nextOf.get(syllable)
  ) {
    route.push(
      syllable === target.syllable
        ? target
        : { character: characters.get(syllable)!, syllable },
    );
  }
  return route;
};

// 提示: names the part to change next on a shortest route
export const showHint = (ladder: Ladder, map: LadderMap): Ladder => {
  if (ladder.state !== 'climbing') {
    return ladder;
  }
  const last = lastSyllable(ladder);
  const [next] = findRoute(map, last, ladder.target);
  return {
    ...ladder,
    hint: (next && findChange(last, next.syllable)?.part) ?? null,
    hasUsedHint: true,
  };
};

export type LadderResult = {
  stepCount: number;
  par: number;
  isFewest: boolean; // Done in par steps, whether or not with 提示
  // A shortest route: from the start once done, beside the reader's, and from
  // where the reader stopped once given up
  route: Rung[];
};

// How a ladder ended, or nothing while climbing
export const getResult = (
  ladder: Ladder,
  map: LadderMap,
): LadderResult | undefined => {
  if (ladder.state === 'climbing') {
    return undefined;
  }
  const isDone = ladder.state === 'done';
  const from = isDone ? ladder.start.syllable : lastSyllable(ladder);
  return {
    stepCount: ladder.steps.length,
    par: ladder.par,
    isFewest: isDone && ladder.steps.length === ladder.par,
    route: findRoute(map, from, ladder.target),
  };
};

export const DIFFICULTIES = [3, 4, 5] as const;

// Not yet climbed
const newLadder = (start: Rung, target: Rung, par: number): Ladder => ({
  start,
  target,
  par,
  steps: [],
  hint: null,
  hasUsedHint: false,
  state: 'climbing',
});

export type Difficulty = (typeof DIFFICULTIES)[number];

// A new ladder whose par is the difficulty, with a start and a target from the
// phrases, and a route as short through shown syllables. It is not the one
// just played, unless no other is that long.
export const pickLadder = (
  map: LadderMap,
  difficulty: Difficulty,
  random: () => number,
  previous?: Ladder,
): Ladder | undefined => {
  const isPrevious = (start: Rung, target: Rung) =>
    previous?.start.syllable === start.syllable &&
    previous.target.syllable === target.syllable;

  let repeat: [Rung, Rung] | undefined;
  for (const start of sample(map.rungs, map.rungs.length, random)) {
    const distances = findDistances(map, start.syllable);
    const shownDistances = findDistances(map, start.syllable, (syllable) =>
      map.characters.has(syllable),
    );
    const targets = map.rungs.filter(
      ({ syllable }) =>
        distances.get(syllable) === difficulty &&
        shownDistances.get(syllable) === difficulty,
    );
    const others = targets.filter((target) => !isPrevious(start, target));
    const [target] = sample(others, 1, random);
    if (target) {
      return newLadder(start, target, difficulty);
    }
    const [previousTarget] = targets;
    repeat ??= previousTarget && [start, previousTarget];
  }
  return repeat && newLadder(...repeat, difficulty);
};
