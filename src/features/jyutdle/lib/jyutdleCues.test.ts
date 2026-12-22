import { describe, expect, it } from 'vitest';
import {
  buildSyllableDictionary,
  type ShownCharacters,
} from '@/features/jyutping/lib/syllables';
import { buildJyutdleDictionary } from './jyutdle';
import {
  getDigraphPositions,
  getDigraphSpans,
  getLivePreview,
  getPreviewCharacter,
} from './jyutdleCues';

const readings = {
  餐: ['caan1'],
  喰: ['caan1'],
  產: ['caan2'],
  殘: ['caan4'],
  棧: ['caan6'],
  㺗: ['caan1'],
  鈪: ['aak2'],
  䦪: ['aat6'],
  壓: ['aat3'],
};

const shownCharacters: ShownCharacters = {
  caan1: '餐',
  caan2: '產',
  caan4: '殘',
  caan6: null,
  aak2: null,
  aat3: '壓',
  aat6: null,
};

const dict = buildJyutdleDictionary(
  buildSyllableDictionary(readings, shownCharacters),
);

describe('getPreviewCharacter and getLivePreview', () => {
  it('should prefer shown characters and fall back to accepted characters when null', () => {
    expect(getPreviewCharacter('caan1', dict)).toBe('餐');
    // caan6 is null in shownCharacters → falls back to accepted characters ('棧')
    expect(getPreviewCharacter('caan6', dict)).toBe('棧');
    // aat6 is null in shownCharacters → falls back to Extension-A char if only one exists
    expect(getPreviewCharacter('aat6', dict)).toBe('䦪');
    expect(getPreviewCharacter('caan5', dict)).toBeUndefined();
  });

  it('should fall back to a CJK Basic character ahead of an extension one listed before it', () => {
    const extensionFirst = buildJyutdleDictionary({
      caan1: { shown: null, characters: '㺗餐' },
    });

    expect(getPreviewCharacter('caan1', extensionFirst)).toBe('餐');
  });

  it('should return stage-1 tone options when all letter slots are filled', () => {
    expect(getLivePreview('caa', 5, dict)).toEqual({
      stage: 'none',
    });
    expect(getLivePreview('caan', 5, dict)).toEqual({
      stage: 'tones',
      letters: 'caan',
      options: [
        { tone: '1', syllable: 'caan1', character: '餐' },
        { tone: '2', syllable: 'caan2', character: '產' },
        { tone: '4', syllable: 'caan4', character: '殘' },
        { tone: '6', syllable: 'caan6', character: '棧' },
      ],
    });
  });

  it('should return stage-2 single character preview when full syllable is entered', () => {
    expect(getLivePreview('caan1', 5, dict)).toEqual({
      stage: 'syllable',
      syllable: 'caan1',
      character: '餐',
    });
    expect(getLivePreview('caan6', 5, dict)).toEqual({
      stage: 'syllable',
      syllable: 'caan6',
      character: '棧',
    });
    expect(getLivePreview('caan5', 5, dict)).toEqual({
      stage: 'none',
    });
  });
});

describe('getDigraphSpans and getDigraphPositions', () => {
  it.each([
    ['caan', [[1, 2]]],
    ['can', []],
    ['zou', []],
    ['ng', [[0, 1]]],
    [
      'gaang',
      [
        [1, 2],
        [3, 4],
      ],
    ],
    [
      'goeng',
      [
        [1, 2],
        [3, 4],
      ],
    ],
    [
      'kwaang',
      [
        [0, 1],
        [2, 3],
        [4, 5],
      ],
    ],
    ['seoi', [[1, 2]]],
    ['syun', [[1, 2]]],
    ['jyu', [[1, 2]]],
    ['g', []],
    ['gw', [[0, 1]]],
  ])('should detect digraph spans for %s', (letters, expected) => {
    expect(getDigraphSpans(letters)).toEqual(expected);
  });

  it('should map adjacent digraphs to separate start/end positions', () => {
    expect(getDigraphPositions('gaang')).toEqual({
      1: 'start',
      2: 'end',
      3: 'start',
      4: 'end',
    });
  });
});
