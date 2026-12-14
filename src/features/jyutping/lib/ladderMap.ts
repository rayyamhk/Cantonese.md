// The syllables a ladder can go through, and the shortest ways between them.
// Two syllables one part apart are neighbours.

import type { AcceptedReadings } from './acceptedReadings';
import { joinParts, PARTS, splitSyllable } from './syllableParts';

// A character with one of its readings: the start, the target, or a step of
// a route
export type Rung = { character: string; syllable: string };

// Each syllable with the one character the game shows for it, or null for a
// rare syllable, which no ladder or route goes through
export type LadderSyllables = Record<string, string | null>;

// The character shown for a syllable in the table, or undefined when rare
// (null) or absent
export const getShownCharacter = (
  syllable: string,
  table: LadderSyllables,
): string | undefined =>
  Object.hasOwn(table, syllable) ? (table[syllable] ?? undefined) : undefined;

// Every syllable that some character reads, the syllables one part from each,
// and the common ones with their characters
export type LadderMap = {
  neighbours: Map<string, string[]>;
  // Where ladders start and end, and what routes go through, in the table's
  // order
  characters: Map<string, string>;
};

// Made once, when the readings have loaded. A character of the table counts
// only where the readings say it reads its syllable, so a stale row drops out
// rather than show a wrong reading.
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
export const findDistances = (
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
export const findPath = (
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

export const isCommon = (map: LadderMap) => (syllable: string) =>
  map.characters.has(syllable);

// A shortest route from a syllable to the target through common syllables,
// without the syllable and ending with the target, or none if there is none
export const findRoute = (map: LadderMap, from: string, target: Rung): Rung[] =>
  findPath(map, from, target.syllable, isCommon(map)).map((syllable) =>
    syllable === target.syllable
      ? target
      : { character: map.characters.get(syllable)!, syllable },
  );

// The steps between two syllables through common ones, where no route through
// rare ones is shorter, or nothing
export const findPar = (map: LadderMap, from: string, to: string) => {
  const par = findDistances(map, from, isCommon(map)).get(to);
  return par === findDistances(map, from).get(to) ? par : undefined;
};
