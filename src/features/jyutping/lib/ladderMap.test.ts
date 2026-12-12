import { describe, expect, it } from 'vitest';
import type { AcceptedReadings } from './acceptedReadings';
import { createLadderMap, type LadderSyllables } from './ladderMap';

// A small map: 貓 maau1 → 交 gaau1 → 搞 gaau2 → 狗 gau2, and a route as short
// through maau2, which only 㐀 reads, so the table leaves it rare. From 㐁
// maau3, rare too, the shortest route is through it.
const mapReadings: AcceptedReadings = {
  貓: ['maau1'],
  交: ['gaau1'],
  搞: ['gaau2'],
  狗: ['gau2'],
  㐀: ['maau2'],
  㐁: ['maau3'],
  天: ['tin1'],
};
const mapSyllables: LadderSyllables = {
  maau1: '貓',
  gaau1: '交',
  gaau2: '搞',
  gau2: '狗',
  tin1: '天',
  maau2: null,
  maau3: null,
};
const map = createLadderMap(mapReadings, mapSyllables);

describe('createLadderMap', () => {
  it("should show each common syllable with the table's character", () => {
    expect(map.characters).toEqual(
      new Map([
        ['maau1', '貓'],
        ['gaau1', '交'],
        ['gaau2', '搞'],
        ['gau2', '狗'],
        ['tin1', '天'],
      ]),
    );
  });

  it('should link every syllable the readings reach, rare ones too', () => {
    expect(map.neighbours.get('maau1')).toEqual(['gaau1', 'maau2', 'maau3']);
    expect(map.neighbours.get('maau3')).toEqual(['maau1', 'maau2']);
  });

  it('should leave out a character of the table that does not read its syllable', () => {
    const wrongMap = createLadderMap(mapReadings, {
      ...mapSyllables,
      tin1: '貓',
    });

    expect(wrongMap.characters.has('tin1')).toBe(false);
  });
});
