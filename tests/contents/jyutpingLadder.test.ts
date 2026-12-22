// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  createSyllableLookup,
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
  const dictionary = createSyllableLookup(file);
  const fileSyllables = Object.keys(file);

  it('should list each syllable that the readings reach, and no other', () => {
    expect(fileSyllables.toSorted()).toEqual(
      dictionary.listAcceptableSyllables().toSorted(),
    );
  });

  it('should list the syllables in order, for a person to find one', () => {
    expect(fileSyllables).toEqual(fileSyllables.toSorted());
  });

  it('should show each syllable with a character that reads it', () => {
    expect(
      Object.entries(file).filter(
        ([syllable, { shown }]) =>
          shown !== null && !dictionary.readsSyllable(shown, syllable),
      ),
    ).toEqual([]);
  });

  it.each(DIFFICULTIES)(
    'should still pick ladders of %i steps',
    (difficulty) => {
      const map = createLadderMap(dictionary);

      expect(pickLadder(map, difficulty, () => 0.5)).toMatchObject({
        par: difficulty,
      });
    },
  );
});
