// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  acceptedReadings,
  readingAdditions,
} from '@/features/jyutping/lib/acceptedReadings';
import {
  createLadderMap,
  DIFFICULTIES,
  pickLadder,
} from '@/features/jyutping/lib/jyutpingLadder';
import { ladderSyllables } from '@/features/jyutping/lib/ladderSyllables';

// The table of 粵拼字梯 against the copied character list, as the page uses it
describe('the syllables of 粵拼字梯', () => {
  const readings = acceptedReadings(
    fs.readFileSync(
      path.join(process.cwd(), 'vendor/rime-cantonese/char.csv'),
      'utf8',
    ),
    readingAdditions,
  );
  const tableSyllables = Object.keys(ladderSyllables);

  it('should list each syllable that the readings reach, and no other', () => {
    const readSyllables = new Set(Object.values(readings).flat());

    // A new syllable waits for a person to add it, shown or rare
    expect(
      [...readSyllables].filter(
        (syllable) => !Object.hasOwn(ladderSyllables, syllable),
      ),
    ).toEqual([]);
    expect(
      tableSyllables.filter((syllable) => !readSyllables.has(syllable)),
    ).toEqual([]);
  });

  it('should list the syllables in order, for a person to find one', () => {
    expect(tableSyllables).toEqual(tableSyllables.toSorted());
  });

  it('should show each syllable with a character that reads it', () => {
    expect(
      Object.entries(ladderSyllables).filter(
        ([syllable, character]) =>
          character !== null && !readings[character]?.includes(syllable),
      ),
    ).toEqual([]);
  });

  it.each(DIFFICULTIES)(
    'should still pick ladders of %i steps',
    (difficulty) => {
      const map = createLadderMap(readings, ladderSyllables);

      expect(pickLadder(map, difficulty, () => 0.5)).toMatchObject({
        par: difficulty,
      });
    },
  );
});
