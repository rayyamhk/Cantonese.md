// The rules of 粵拼Ladder, a Jyutping ladder: from a start to a target, each step
// is a character that reads one part away from the syllable above it, where a
// part is the initial, the final or the tone. A ladder is plain data that each
// move turns into the next. The readings and the table of syllables come in as
// arguments.

import { sample } from '@/lib/sample';
import type { AcceptedReadings } from './acceptedReadings';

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
  // The paths left by going back, each from the start, the newest first. None
  // is the beginning of another, so together they make a tree of what was
  // tried. Kept only for this ladder.
  paths: Step[][];
  hint: Part | null; // What 提示 named, until the next step or going back
  hintCount: number; // How many times 提示 told the reader something new
  state: 'climbing' | 'done' | 'givenUp';
};

// The rung that the next step goes on from: the last step, or the start
export const getLastRung = ({ steps, start }: Ladder): Rung =>
  steps.at(-1) ?? start;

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

  const last = getLastRung(ladder).syllable;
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
// that step would ask nothing of the reader. A rung that is not one part from
// the last is not taken.
export const takeStep = (ladder: Ladder, rung: Rung): Ladder => {
  const change = findChange(getLastRung(ladder).syllable, rung.syllable);
  if (ladder.state !== 'climbing' || !change) {
    return ladder;
  }
  const { target } = ladder;
  const step: Step = { ...rung, change };
  const lastChange = findChange(step.syllable, target.syllable);
  return {
    ...ladder,
    steps: lastChange
      ? [...ladder.steps, step, { ...target, change: lastChange }]
      : [...ladder.steps, step],
    hint: null,
    state: lastChange ? 'done' : 'climbing',
  };
};

const isSameRung = (a: Rung, b: Rung) =>
  a.character === b.character && a.syllable === b.syllable;

// Whether the path begins with the steps, or is them
const beginsWith = (path: Step[], steps: Step[]) =>
  steps.length <= path.length &&
  steps.every((step, index) => isSameRung(step, path[index]!));

// Keeps the steps being left as a path, unless a path already holds them
const keepPath = (paths: Step[][], left: Step[]) =>
  left.length === 0 || paths.some((path) => beginsWith(path, left))
    ? paths
    : [left, ...paths.filter((path) => !beginsWith(left, path))];

// Goes back to the rung after the given number of steps, 0 for the start,
// which costs nothing. The steps after it are kept as a path.
export const goBackTo = (ladder: Ladder, length: number): Ladder =>
  ladder.state === 'climbing' && length >= 0 && length < ladder.steps.length
    ? {
        ...ladder,
        steps: ladder.steps.slice(0, length),
        paths: keepPath(ladder.paths, ladder.steps),
        hint: null,
      }
    : ladder;

// 撤回: goes back one step
export const undoStep = (ladder: Ladder): Ladder =>
  goBackTo(ladder, ladder.steps.length - 1);

// Takes up a path tried before, to its end, keeping the one it leaves
export const followPath = (ladder: Ladder, path: Step[]): Ladder =>
  ladder.state === 'climbing' &&
  ladder.paths.some(
    (kept) => kept.length === path.length && beginsWith(kept, path),
  )
    ? {
        ...ladder,
        steps: path,
        paths: keepPath(ladder.paths, ladder.steps),
        hint: null,
      }
    : ladder;

// The paths tried that leave the steps at the rung after the given number of
// them, 0 for the start: one for each step they go on by, the newest. At the
// last rung, they are the paths that went on from it.
export const getBranches = (ladder: Ladder, length: number): Step[][] => {
  const here = ladder.steps.slice(0, length);
  const onward = ladder.steps[length];
  const branches: Step[][] = [];
  for (const path of ladder.paths) {
    const next = path[length];
    if (
      next &&
      beginsWith(path, here) &&
      !(onward && isSameRung(next, onward)) &&
      !branches.some((branch) => isSameRung(branch[length]!, next))
    ) {
      branches.push(path);
    }
  }
  return branches;
};

// 睇答案: ends the ladder, not done
export const giveUp = (ladder: Ladder): Ladder =>
  ladder.state === 'climbing' ? { ...ladder, state: 'givenUp' } : ladder;

// Each syllable with the one character the game shows for it, or null for a
// rare syllable, which no ladder or route goes through
export type LadderSyllables = Record<string, string | null>;

// Every syllable that some character reads, the syllables one part from each,
// and the common ones with their characters
export type LadderMap = {
  neighbours: Map<string, string[]>;
  // Where ladders start and end, and what routes go through, in the table's
  // order
  characters: Map<string, string>;
};

// Made once, when the readings have loaded. A character of the table counts
// only where the readings say it reads its syllable.
export const createLadderMap = (
  readings: AcceptedReadings,
  table: LadderSyllables,
): LadderMap => {
  const syllables = [...new Set(Object.values(readings).flat())];
  const characters = new Map(
    Object.entries(table).flatMap(([syllable, character]) =>
      character &&
      Object.hasOwn(readings, character) &&
      readings[character]?.includes(syllable)
        ? [[syllable, character] as const]
        : [],
    ),
  );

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
  return { neighbours, characters };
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

// The syllables after the first on a shortest path to the last, through those
// that may be passed, or none if there is no such path
const findPath = (
  map: LadderMap,
  from: string,
  to: string,
  mayPass: (syllable: string) => boolean = () => true,
) => {
  const distances = findDistances(
    map,
    to,
    (syllable) => syllable === from || mayPass(syllable),
  );
  const path: string[] = [];
  let syllable = from;
  for (let distance = distances.get(from) ?? 0; distance > 0; distance--) {
    const closer = distance - 1;
    syllable = map.neighbours
      .get(syllable)!
      .find((next) => distances.get(next) === closer)!;
    path.push(syllable);
  }
  return path;
};

const isCommon = (map: LadderMap) => (syllable: string) =>
  map.characters.has(syllable);

// A shortest route from a syllable to the target through common syllables,
// without the syllable and ending with the target, or none if there is none
const findRoute = (map: LadderMap, from: string, target: Rung): Rung[] =>
  findPath(map, from, target.syllable, isCommon(map)).map((syllable) =>
    syllable === target.syllable
      ? target
      : { character: map.characters.get(syllable)!, syllable },
  );

// A shortest route from the last rung to the target through common syllables,
// without the last rung, or none where no common route leads back. The game
// shows it while climbing only in development.
export const getRoute = (ladder: Ladder, map: LadderMap): Rung[] =>
  findRoute(map, getLastRung(ladder).syllable, ladder.target);

// 提示: names the part to change next on a shortest route through common
// syllables. Where none leads back to them, it names the part on a shortest
// route through any: it shows no character, so no rare one. Asked again before
// the reader moves, it says the same, so that counts once.
export const showHint = (ladder: Ladder, map: LadderMap): Ladder => {
  if (ladder.state !== 'climbing') {
    return ladder;
  }
  const last = getLastRung(ladder).syllable;
  const { syllable } = ladder.target;
  const [next] = [
    ...findPath(map, last, syllable, isCommon(map)),
    ...findPath(map, last, syllable),
  ];
  const part = next && findChange(last, next)?.part;
  return part && ladder.hint === null
    ? { ...ladder, hint: part, hintCount: ladder.hintCount + 1 }
    : ladder;
};

export type LadderResult = {
  stepCount: number;
  par: number;
  isFewest: boolean; // Done in par steps, whether or not with 提示
  // A shortest route, beginning with the rung it runs from: the start once
  // done, beside the reader's, and where the reader stopped once given up,
  // unless no route leads back from there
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
  const { start, steps, target, par } = ladder;
  const isDone = ladder.state === 'done';
  const stopped = getLastRung(ladder);
  const fromStopped = isDone ? [] : findRoute(map, stopped.syllable, target);
  return {
    stepCount: steps.length,
    par,
    isFewest: isDone && steps.length === par,
    route:
      fromStopped.length > 0
        ? [stopped, ...fromStopped]
        : [start, ...findRoute(map, start.syllable, target)],
  };
};

export const DIFFICULTIES = [3, 4, 5] as const;

// Not yet climbed
const newLadder = (start: Rung, target: Rung, par: number): Ladder => ({
  start,
  target,
  par,
  steps: [],
  paths: [],
  hint: null,
  hintCount: 0,
  state: 'climbing',
});

export type Difficulty = (typeof DIFFICULTIES)[number];

// The steps between two syllables through common ones, where no route through
// rare ones is shorter, or nothing
export const findPar = (map: LadderMap, from: string, to: string) => {
  const par = findDistances(map, from, isCommon(map)).get(to);
  return par === findDistances(map, from).get(to) ? par : undefined;
};

// A new ladder from a start to a target, or nothing where they have no par
export const createLadder = (
  map: LadderMap,
  start: Rung,
  target: Rung,
): Ladder | undefined => {
  const par = findPar(map, start.syllable, target.syllable);
  return par === undefined ? undefined : newLadder(start, target, par);
};

// The common syllables at each par from a start. A schedule asks for the same
// ones every day, so they are kept for as long as the map is.
const targetsOfMap = new WeakMap<LadderMap, Map<string, Map<number, Rung[]>>>();

const getTargets = (map: LadderMap, start: string) => {
  const targetsOfStart =
    targetsOfMap.get(map) ?? new Map<string, Map<number, Rung[]>>();
  targetsOfMap.set(map, targetsOfStart);
  const known = targetsOfStart.get(start);
  if (known) {
    return known;
  }

  const targets = new Map<number, Rung[]>();
  const distances = findDistances(map, start);
  const commonDistances = findDistances(map, start, isCommon(map));
  for (const [syllable, par] of commonDistances) {
    if (par === distances.get(syllable)) {
      const character = map.characters.get(syllable)!;
      const atPar = targets.get(par) ?? [];
      atPar.push({ character, syllable });
      targets.set(par, atPar);
    }
  }
  targetsOfStart.set(start, targets);
  return targets;
};

// A new ladder whose par is the difficulty, with a start and a target from the
// table, counted through common syllables. No route through rare syllables is
// shorter, so no reader can beat par. Only ends that are allowed are picked,
// so there may be no ladder left.
export const pickLadder = (
  map: LadderMap,
  difficulty: Difficulty,
  random: () => number,
  isAllowed: (start: Rung, target: Rung) => boolean = () => true,
): Ladder | undefined => {
  const rungs = [...map.characters].map(([syllable, character]) => ({
    character,
    syllable,
  }));
  for (const start of sample(rungs, rungs.length, random)) {
    const targets = getTargets(map, start.syllable).get(difficulty) ?? [];
    const [target] = sample(
      targets.filter((target) => isAllowed(start, target)),
      1,
      random,
    );
    if (target) {
      return newLadder(start, target, difficulty);
    }
  }
  return undefined;
};
