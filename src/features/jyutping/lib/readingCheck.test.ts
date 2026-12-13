import { describe, expect, it } from 'vitest';
import type { ApprovedReading } from './approvedReadings';
import {
  describeUnknownReading,
  findUnknownReadings,
  findUnusedApprovals,
  type ReadingSources,
} from './readingCheck';

// What to-jyutping picks in one text, with null for what it can't read
const sourcesOf = (
  acceptedReadings: ReadingSources['acceptedReadings'],
  picks: Record<string, string> = {},
): ReadingSources => ({
  acceptedReadings,
  converter: {
    getJyutpingList: (text) =>
      [...text].map((character) => [character, picks[character] ?? null]),
  },
});

const approve = (character: string, reading: string): ApprovedReading => ({
  character,
  reading,
  entry: '神檯貓屎',
  reason: '粵典',
});

describe('findUnknownReadings', () => {
  it('should know a reading that the character is accepted with', () => {
    const sources = sourcesOf({ 行: ['haang4', 'hang4'], 路: ['lou6'] });
    expect(findUnknownReadings('行路', 'haang4 lou6', sources, [])).toEqual([]);
    expect(findUnknownReadings('行路', 'hang4 lou6', sources, [])).toEqual([]);
  });

  it('should know the reading that to-jyutping picks in that text', () => {
    const sources: ReadingSources = {
      acceptedReadings: { 電: ['din6'], 話: ['waa6'] },
      converter: {
        getJyutpingList: (text) =>
          text === '電話'
            ? [
                ['電', 'din6'],
                ['話', 'waa2'],
              ]
            : [['話', 'waa6']],
      },
    };
    expect(findUnknownReadings('電話', 'din6 waa2', sources, [])).toEqual([]);
    expect(findUnknownReadings('話', 'waa2', sources, [])).toHaveLength(1);
  });

  it('should find a reading that no source gives, with the mistake in it', () => {
    const sources = sourcesOf({ 暗: ['am3'], 底: ['dai2'] });
    expect(findUnknownReadings('暗底', 'ngam3 dai2', sources, [])).toEqual([
      {
        character: '暗',
        reading: 'ngam3',
        nearest: 'am3',
        explanations: ['好多人喺前面加咗 ng。'],
      },
    ]);
  });

  it('should find each unknown reading of a text', () => {
    const sources = sourcesOf({ 大: ['daai6'], 汗: ['hon6'] });
    const unknown = findUnknownReadings(
      '大汗大汗',
      'daai6 hon4 daai6 hon4',
      sources,
      [],
    );
    expect(unknown.map(({ reading }) => reading)).toEqual(['hon4', 'hon4']);
  });

  it('should skip punctuation, which has no syllable', () => {
    const sources = sourcesOf({ 食: ['sik6'], 飯: ['faan6'], 𡁻: ['ziu6'] });
    expect(
      findUnknownReadings('食，𡁻「飯」！', 'sik6 ziu6 faan6', sources, []),
    ).toEqual([]);
  });

  it('should leave out an approved reading of the same character only', () => {
    const sources = sourcesOf({ 輕: ['hing1'], 兄: ['hing1'] });
    const approved = [approve('輕', 'heng1')];
    const unknown = findUnknownReadings(
      '輕兄輕',
      'heng1 heng1 heng3',
      sources,
      approved,
    );
    expect(unknown).toMatchObject([
      { character: '兄', reading: 'heng1' },
      { character: '輕', reading: 'heng3' },
    ]);
  });

  describe('the nearest known reading', () => {
    const nearestOf = (reading: string, ...known: string[]) =>
      findUnknownReadings('字', reading, sourcesOf({ 字: known }), [])[0]
        ?.nearest;

    it('should be one with the same letters first', () => {
      expect(nearestOf('ngam3', 'am3', 'ngam1')).toBe('ngam1');
    });

    it('should then be the one with the fewest mistakes between', () => {
      expect(nearestOf('ngam3', 'am6', 'am3')).toBe('am3');
    });

    it('should prefer one that a mistake explains to one that none does', () => {
      expect(nearestOf('ngam3', 'ziu3', 'ziu6', 'am6')).toBe('am6');
    });

    it('should then be the first', () => {
      expect(nearestOf('ngam3', 'ziu6', 'fu3')).toBe('ziu6');
    });

    it('should count the reading that to-jyutping picks', () => {
      const sources = sourcesOf({ 檯: ['toi4'] }, { 檯: 'toi2' });
      expect(findUnknownReadings('檯', 'doi2', sources, [])).toMatchObject([
        { nearest: 'toi2' },
      ]);
    });
  });

  it('should explain nothing when only the tone can be explained', () => {
    const sources = sourcesOf({ 篋: ['haap6'] });
    expect(findUnknownReadings('篋', 'gip1', sources, [])).toEqual([
      { character: '篋', reading: 'gip1', nearest: 'haap6', explanations: [] },
    ]);
  });

  it('should find a character that no source reads', () => {
    expect(findUnknownReadings('𡁻', 'ziu6', sourcesOf({}), [])).toEqual([
      {
        character: '𡁻',
        reading: 'ziu6',
        nearest: undefined,
        explanations: [],
      },
    ]);
  });
});

describe('describeUnknownReading', () => {
  const unknown = { character: '暗', reading: 'ngam3' };

  it('should name the nearest reading and say why', () => {
    expect(
      describeUnknownReading({
        ...unknown,
        nearest: 'am6',
        explanations: ['好多人喺前面加咗 ng。', '3 係中，6 係低。'],
      }),
    ).toBe(
      '暗 ngam3 is unknown. It may be am6: 好多人喺前面加咗 ng。3 係中，6 係低。',
    );
  });

  it('should name the nearest reading alone when no rule explains it', () => {
    expect(
      describeUnknownReading({ ...unknown, nearest: 'ziu6', explanations: [] }),
    ).toBe('暗 ngam3 is unknown. It may be ziu6.');
  });

  it('should say so when no source reads the character', () => {
    expect(
      describeUnknownReading({
        ...unknown,
        nearest: undefined,
        explanations: [],
      }),
    ).toBe('暗 ngam3 is unknown. No source reads this character.');
  });
});

describe('findUnusedApprovals', () => {
  it('should find an approval whose reading no text has', () => {
    const used = approve('檯', 'toi2');
    const unused = approve('檯', 'toi5');
    expect(
      findUnusedApprovals(
        [
          { text: '神，檯', jyutping: 'san4 toi2' },
          { text: '抬', jyutping: 'toi5' },
        ],
        [used, unused],
      ),
    ).toEqual([unused]);
  });
});
