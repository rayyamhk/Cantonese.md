// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  createSyllableLookup,
  indexSyllables,
  type SyllableDictionary,
} from '@/features/jyutping/lib/syllables';
import { createLadderMap } from '@/features/jyutpingLadder/lib/ladderMap';
import {
  DIFFICULTIES,
  pickLadder,
} from '@/features/jyutpingLadder/lib/ladderPicking';

// The syllable dictionary against the rules of 粵拼Ladder, as the page uses it
describe('the syllables of 粵拼Ladder', () => {
  const file = JSON.parse(
    fs.readFileSync(
      path.join(process.cwd(), 'public/api/syllables.json'),
      'utf8',
    ),
  ) as SyllableDictionary;
  const { readings, shownCharacters } = indexSyllables(file);
  const dictionarySyllables = Object.keys(shownCharacters);

  it('should list each syllable that the readings reach, and no other', () => {
    const readSyllables = new Set(Object.values(readings).flat());

    // A new syllable waits for a person to add it, shown or rare
    expect(
      [...readSyllables].filter(
        (syllable) => !Object.hasOwn(shownCharacters, syllable),
      ),
    ).toEqual([]);
    expect(
      dictionarySyllables.filter((syllable) => !readSyllables.has(syllable)),
    ).toEqual([]);
  });

  it('should list the syllables in order, for a person to find one', () => {
    expect(dictionarySyllables).toEqual(dictionarySyllables.toSorted());
  });

  it('should show each syllable with a character that reads it', () => {
    expect(
      Object.entries(shownCharacters).filter(
        ([syllable, character]) =>
          character !== null && !readings[character]?.includes(syllable),
      ),
    ).toEqual([]);
  });

  it.each(DIFFICULTIES)(
    'should still pick ladders of %i steps',
    (difficulty) => {
      const map = createLadderMap(createSyllableLookup(file));

      expect(pickLadder(map, difficulty, () => 0.5)).toMatchObject({
        par: difficulty,
      });
    },
  );
});
