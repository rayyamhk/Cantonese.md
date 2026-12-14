// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import { ladderSyllables } from '@/features/jyutping/lib/ladderSyllables';
import {
  indexSyllables,
  type SyllableDictionary,
} from '@/features/jyutping/lib/syllables';

describe('the syllable dictionary in public/api/syllables.json', () => {
  const syllables = JSON.parse(
    fs.readFileSync(
      path.join(process.cwd(), 'public/api/syllables.json'),
      'utf8',
    ),
  ) as SyllableDictionary;

  const oldReadings = JSON.parse(
    fs.readFileSync(
      path.join(process.cwd(), 'public/api/accepted-readings.json'),
      'utf8',
    ),
  ) as AcceptedReadings;

  const { readings, shownCharacters } = indexSyllables(syllables);

  it('should produce the same shown character lookup and syllable order as ladderSyllables', () => {
    expect(shownCharacters).toEqual(ladderSyllables);
    expect(Object.keys(shownCharacters)).toEqual(Object.keys(ladderSyllables));
  });

  it('should produce the same readings per character as accepted-readings.json, with order differing only for 啊 and 聽', () => {
    expect(Object.keys(readings).toSorted()).toEqual(
      Object.keys(oldReadings).toSorted(),
    );

    const differentSets: string[] = [];
    const differentOrder: string[] = [];
    for (const [character, expected] of Object.entries(oldReadings)) {
      const actual = readings[character] ?? [];
      if (actual.toSorted().join(' ') !== expected.toSorted().join(' ')) {
        differentSets.push(character);
      } else if (actual.join(' ') !== expected.join(' ')) {
        differentOrder.push(character);
      }
    }

    expect(differentSets).toEqual([]);
    expect(differentOrder.toSorted()).toEqual(['啊', '聽'].toSorted());
  });

  it('should list each shown character among the characters of its syllable', () => {
    const problems = Object.entries(syllables).flatMap(
      ([syllable, { shown, characters }]) => {
        const chars = [...characters];
        const issues: string[] = [];
        if (chars.length === 0) {
          issues.push(`${syllable}: empty characters`);
        }
        if (new Set(chars).size !== chars.length) {
          issues.push(`${syllable}: duplicate characters`);
        }
        if (shown !== null) {
          if ([...shown].length !== 1) {
            issues.push(`${syllable}: shown is not one character (${shown})`);
          } else if (!chars.includes(shown)) {
            issues.push(
              `${syllable}: shown character ${shown} is not in characters`,
            );
          }
        }
        return issues;
      },
    );

    expect(problems).toEqual([]);
  });

  it('should keep each syllable’s characters in the order of accepted-readings.json', () => {
    const expectedBySyllable = new Map<string, string[]>();
    for (const [character, own] of Object.entries(oldReadings)) {
      for (const syllable of own) {
        let list = expectedBySyllable.get(syllable);
        if (!list) {
          list = [];
          expectedBySyllable.set(syllable, list);
        }
        list.push(character);
      }
    }

    const mismatches = Object.entries(syllables).flatMap(
      ([syllable, { characters }]) => {
        const expected = (expectedBySyllable.get(syllable) ?? []).join('');
        return characters === expected ? [] : [syllable];
      },
    );

    expect(mismatches).toEqual([]);
  });
});
