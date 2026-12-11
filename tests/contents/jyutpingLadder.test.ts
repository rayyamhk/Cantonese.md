// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { idiomEntries } from '@/features/idioms/lib/idiomEntries';
import {
  acceptedReadings,
  readingAdditions,
} from '@/features/jyutping/lib/acceptedReadings';
import { commonCharacters } from '@/features/jyutping/lib/commonCharacters';
import {
  createLadderMap,
  DIFFICULTIES,
  pickLadder,
} from '@/features/jyutping/lib/jyutpingLadder';
import { phrasesFromIdioms } from '@/features/jyutping/lib/jyutpingPhrases';

// The map of 粵拼字梯 as the page makes it, from the copied lists and the idioms
describe('the characters that 粵拼字梯 shows', () => {
  const readList = (listPath: string) =>
    fs.readFileSync(path.join(process.cwd(), listPath), 'utf8');
  const readings = acceptedReadings(
    readList('vendor/rime-cantonese/char.csv'),
    readingAdditions,
  );
  const common = commonCharacters(readList('vendor/unihan/kGradeLevel.txt'));
  const idioms = idiomEntries.list({ skipInvalid: true });
  const explanations = idioms.map(({ explanation }) => explanation);
  const map = createLadderMap(
    readings,
    phrasesFromIdioms(idioms),
    explanations,
    common,
  );
  const shown = [...map.characters.values()];

  it('should show each syllable with a character of the site or a common one', () => {
    const siteText = new Set(
      idioms.flatMap(({ term, answer, explanation }) => [
        ...term,
        ...answer,
        ...explanation,
      ]),
    );
    const commonSet = new Set(common.flatMap((year) => [...year]));

    expect(
      shown.filter(
        (character) => !siteText.has(character) && !commonSet.has(character),
      ),
    ).toEqual([]);
  });

  it('should hide the syllables that only rare characters read', () => {
    expect(map.characters.has('laai5')).toBe(false);
    expect(map.characters.has('waai2')).toBe(false);
  });

  it('should never show a simplified character for a traditional one', () => {
    expect(shown).not.toContain('坏');
    expect(map.characters.get('waai6')).toBe('壞');
  });

  it.each(DIFFICULTIES)(
    'should still pick ladders of %i steps',
    (difficulty) => {
      expect(pickLadder(map, difficulty, () => 0.5)).toMatchObject({
        par: difficulty,
      });
    },
  );
});
