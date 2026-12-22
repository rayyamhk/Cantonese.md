import { describe, expect, it } from 'vitest';
import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import type { ShownCharacters } from '@/features/jyutping/lib/syllables';
import { createTestLookup } from '@/testing/mocks/syllableLookup';
import type { Ladder } from './jyutpingLadder';
import { createLadderMap } from './ladderMap';
import { pickLadder } from './ladderPicking';

describe('pickLadder', () => {
  // A row of syllables, each one part from the next and two from any other:
  // maau1 → gaau1 → gaau2 → gau2 → zau2 → zau6
  const rowReadings: AcceptedReadings = {
    貓: ['maau1'],
    交: ['gaau1'],
    搞: ['gaau2'],
    九: ['gau2'],
    走: ['zau2'],
    就: ['zau6'],
    天: ['tin1'],
  };
  const rowShownCharacters: ShownCharacters = {
    maau1: '貓',
    gaau1: '交',
    gaau2: '搞',
    gau2: '九',
    zau2: '走',
    zau6: '就',
    tin1: '天',
  };
  const rowMap = createLadderMap(
    createTestLookup(rowReadings, rowShownCharacters),
  );
  const ends = (ladder: Ladder | undefined) =>
    ladder && [ladder.start.syllable, ladder.target.syllable].sort();

  it.each([3, 4, 5] as const)(
    'should pick a start and target %i steps apart, from the shown characters',
    (difficulty) => {
      for (const value of [0, 0.3, 0.6, 0.99]) {
        const ladder = pickLadder(rowMap, difficulty, () => value);

        expect(ladder).toMatchObject({
          par: difficulty,
          steps: [],
          paths: [],
          hint: null,
          hintCount: 0,
          state: 'climbing',
        });
        const { start, target } = ladder!;
        expect(rowShownCharacters[start.syllable]).toBe(start.character);
        expect(rowShownCharacters[target.syllable]).toBe(target.character);
      }
    },
  );

  it('should pick the ends 5 steps apart', () => {
    expect(ends(pickLadder(rowMap, 5, () => 0))).toEqual(['maau1', 'zau6']);
  });

  it('should pick only a ladder that is allowed', () => {
    for (const value of [0, 0.3, 0.6, 0.99]) {
      const first = pickLadder(rowMap, 5, () => value)!;
      const next = pickLadder(
        rowMap,
        5,
        () => value,
        (start) => start.syllable !== first.start.syllable,
      )!;

      expect(next.start.syllable).toBe(first.target.syllable);
      expect(next.target.syllable).toBe(first.start.syllable);
    }

    expect(
      pickLadder(
        rowMap,
        5,
        () => 0,
        () => false,
      ),
    ).toBeUndefined();
  });

  it('should not pick a ladder whose shortest route needs a rare syllable', () => {
    // maau1 → gaau1 → gaau2 → gau2, where only 㐀 reads gaau2
    const readings = {
      貓: ['maau1'],
      交: ['gaau1'],
      㐀: ['gaau2'],
      狗: ['gau2'],
    };
    const syllables = { maau1: '貓', gaau1: '交', gau2: '狗' };

    expect(
      pickLadder(
        createLadderMap(
          createTestLookup(readings, { ...syllables, gaau2: null }),
        ),
        3,
        () => 0,
      ),
    ).toBeUndefined();
    expect(
      pickLadder(
        createLadderMap(
          createTestLookup(readings, { ...syllables, gaau2: '㐀' }),
        ),
        3,
        () => 0,
      ),
    ).toMatchObject({ par: 3 });
  });

  it('should not pick a ladder that a rare syllable makes shorter', () => {
    // 3 steps through rare 㐀 gaau2, and 4 through common ones:
    // maau1 → gaau1 → 乙 gaau3 → 丙 gau3 → gau2
    const readings = {
      貓: ['maau1'],
      交: ['gaau1'],
      㐀: ['gaau2'],
      狗: ['gau2'],
      乙: ['gaau3'],
      丙: ['gau3'],
    };
    const rareMap = createLadderMap(
      createTestLookup(readings, {
        maau1: '貓',
        gaau1: '交',
        gaau2: null,
        gau2: '狗',
        gaau3: '乙',
        gau3: '丙',
      }),
    );

    // 貓 to 狗 is neither 3 steps, which shows no route that short, nor 4,
    // which a reader could beat. Other ladders in the map are fair.
    for (const difficulty of [3, 4] as const) {
      for (const value of [0, 0.3, 0.6, 0.99]) {
        expect(ends(pickLadder(rareMap, difficulty, () => value))).not.toEqual([
          'gau2',
          'maau1',
        ]);
      }
    }
  });

  it('should give nothing when no common syllables are that far apart', () => {
    const shortMap = createLadderMap(
      createTestLookup(rowReadings, { maau1: '貓', gaau1: '交' }),
    );

    expect(pickLadder(shortMap, 3, () => 0)).toBeUndefined();
  });
});
