import type { LadderSyllables } from '@/features/jyutping/lib/ladderMap';
import type { LadderSchedule } from '@/features/jyutping/lib/ladderSchedule';
import { buildSyllableDictionary } from '@/features/jyutping/lib/syllables';

// A small syllable dictionary in place of the real one, in which 貓 maau1 is 3
// steps from 狗 gau2.
const shownCharacters: LadderSyllables = {
  maau1: '貓',
  gaau1: '交',
  gaau2: '搞',
  gau2: '狗',
  tin1: '天',
  maau2: '冇',
  maau3: null,
  gaau3: null,
  zau2: null,
  zau3: null,
  gaai3: null,
};

const readings = {
  貓: ['maau1'],
  交: ['gaau1'],
  搞: ['gaau2'],
  狗: ['gau2'],
  天: ['tin1'],
  // Two readings one tone from gaau1
  㐂: ['gaau2', 'gaau3'],
  走: ['zau2'],
  奏: ['zau3'],
  冇: ['maau2'],
  // Rare: no ladder or route goes through it
  㐁: ['maau3'],
  // Rare, and from gaai3 only rare gaau3 leads on
  㐃: ['gaau3'],
  㐄: ['gaai3'],
};

// One ladder a day, there and then back
const schedule: LadderSchedule = {
  '2026-12-11': ['貓 maau1', '狗 gau2'],
  '2026-12-12': ['狗 gau2', '貓 maau1'],
};

export const ladderFiles: Record<string, unknown> = {
  '/api/syllables.json': buildSyllableDictionary(readings, shownCharacters),
  '/api/ladder-schedule.json': schedule,
};
