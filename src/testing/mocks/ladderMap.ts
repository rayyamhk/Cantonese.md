import type { AcceptedReadings } from '@/features/jyutping/lib/acceptedReadings';
import type { ShownCharacters } from '@/features/jyutping/lib/syllables';

// A small map: 貓 maau1 → 交 gaau1 → 搞 gaau2 → 狗 gau2, and a route as short
// through maau2, which only 㐀 reads, so the syllable dictionary leaves it
// rare. From 㐁 maau3, rare too, the shortest route is through it.
export const mapReadings: AcceptedReadings = {
  貓: ['maau1'],
  交: ['gaau1'],
  搞: ['gaau2'],
  狗: ['gau2'],
  㐀: ['maau2'],
  㐁: ['maau3'],
  天: ['tin1'],
};
export const mapSyllables: ShownCharacters = {
  maau1: '貓',
  gaau1: '交',
  gaau2: '搞',
  gau2: '狗',
  tin1: '天',
  maau2: null,
  maau3: null,
};
