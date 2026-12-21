// Picks a ladder to play. Only the schedule needs it, as the page plays the
// ladder of the day.

import type { CharacterSyllable } from '@/features/jyutping/lib/characterSyllable';
import { sample } from '@/lib/sample';
import { type Ladder, newLadder } from './jyutpingLadder';
import { findDistances, isCommon, type LadderMap } from './ladderMap';

export const DIFFICULTIES = [3, 4, 5] as const;

export type Difficulty = (typeof DIFFICULTIES)[number];

// The common syllables at each par from a start. A schedule asks for the same
// ones every day, so they are kept for as long as the map is.
const targetsOfMap = new WeakMap<
  LadderMap,
  Map<string, Map<number, CharacterSyllable[]>>
>();

const getTargets = (map: LadderMap, start: string) => {
  const targetsOfStart =
    targetsOfMap.get(map) ??
    new Map<string, Map<number, CharacterSyllable[]>>();
  targetsOfMap.set(map, targetsOfStart);
  const known = targetsOfStart.get(start);
  if (known) {
    return known;
  }

  const targets = new Map<number, CharacterSyllable[]>();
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

// A new ladder whose par is the difficulty, with a common start and target,
// counted through common syllables. No route through rare syllables is
// shorter, so no reader can beat par. Only ends that are allowed are picked,
// so there may be no ladder left.
export const pickLadder = (
  map: LadderMap,
  difficulty: Difficulty,
  random: () => number,
  isAllowed: (
    start: CharacterSyllable,
    target: CharacterSyllable,
  ) => boolean = () => true,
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
