// What 粵拼對照表 teaches: the three parts of a syllable, each with an
// everyday example picked for the parts in syllableParts. Its tones are the
// inventory's own. Every example is checked against to-jyutping, and against
// the part it shows, so a typo here fails the tests. The colloquial finals eu,
// em, ep and oet are left out: no everyday character reads them, and LSHK's
// full chart, linked from 粵拼對照表, has them.

import {
  type Initial,
  INITIALS as PART_INITIALS,
  NUCLEI,
  SYLLABIC_NASALS,
  TONES,
} from './syllableParts';

// An example character, and the syllable it is written as
export type CharacterSyllable = { character: string; syllable: string };

// No initial is the empty string, as in 鴉 aa1
export type InitialExample = { initial: string; example: CharacterSyllable };

export type FinalExample = { final: string; example: CharacterSyllable };

// The finals that start with one vowel, by their ending: none, -i, -u, -m,
// -n, -ng, -p, -t, -k. The last row is the syllabic nasals.
export type FinalRow = { vowel: string; finals: FinalExample[] };

const example = (character: string, syllable: string): CharacterSyllable => ({
  character,
  syllable,
});

// An everyday example of each initial, all with the final aa
const INITIAL_EXAMPLES: Record<Initial, CharacterSyllable> = {
  b: example('爸', 'baa1'),
  p: example('怕', 'paa3'),
  m: example('媽', 'maa1'),
  f: example('花', 'faa1'),
  d: example('打', 'daa2'),
  t: example('他', 'taa1'),
  n: example('拿', 'naa4'),
  l: example('啦', 'laa1'),
  g: example('家', 'gaa1'),
  k: example('卡', 'kaa1'),
  ng: example('牙', 'ngaa4'),
  h: example('蝦', 'haa1'),
  gw: example('瓜', 'gwaa1'),
  kw: example('誇', 'kwaa1'),
  w: example('蛙', 'waa1'),
  '': example('鴉', 'aa1'),
  z: example('渣', 'zaa1'),
  c: example('茶', 'caa4'),
  s: example('沙', 'saa1'),
  j: example('也', 'jaa5'),
};

// In the inventory's order, four to a row, with no initial in the gap
export const INITIALS: InitialExample[] = PART_INITIALS.map((initial) => ({
  initial,
  example: INITIAL_EXAMPLES[initial],
}));

// An everyday example of each final of the inventory
const FINAL_EXAMPLES: Record<string, CharacterSyllable> = {
  aa: example('家', 'gaa1'),
  aai: example('街', 'gaai1'),
  aau: example('交', 'gaau1'),
  aam: example('三', 'saam1'),
  aan: example('山', 'saan1'),
  aang: example('生', 'saang1'),
  aap: example('鴨', 'aap3'),
  aat: example('八', 'baat3'),
  aak: example('白', 'baak6'),
  ai: example('雞', 'gai1'),
  au: example('狗', 'gau2'),
  am: example('心', 'sam1'),
  an: example('新', 'san1'),
  ang: example('燈', 'dang1'),
  ap: example('濕', 'sap1'),
  at: example('七', 'cat1'),
  ak: example('北', 'bak1'),
  e: example('車', 'ce1'),
  ei: example('四', 'sei3'),
  eng: example('鏡', 'geng3'),
  ek: example('石', 'sek6'),
  i: example('詩', 'si1'),
  iu: example('笑', 'siu3'),
  im: example('甜', 'tim4'),
  in: example('天', 'tin1'),
  ing: example('星', 'sing1'),
  ip: example('接', 'zip3'),
  it: example('熱', 'jit6'),
  ik: example('色', 'sik1'),
  o: example('歌', 'go1'),
  oi: example('愛', 'oi3'),
  ou: example('好', 'hou2'),
  on: example('安', 'on1'),
  ong: example('江', 'gong1'),
  ot: example('渴', 'hot3'),
  ok: example('學', 'hok6'),
  u: example('夫', 'fu1'),
  ui: example('杯', 'bui1'),
  un: example('碗', 'wun2'),
  ung: example('東', 'dung1'),
  ut: example('活', 'wut6'),
  uk: example('屋', 'uk1'),
  oe: example('靴', 'hoe1'),
  oeng: example('香', 'hoeng1'),
  oek: example('腳', 'goek3'),
  eoi: example('水', 'seoi2'),
  eon: example('春', 'ceon1'),
  eot: example('出', 'ceot1'),
  yu: example('書', 'syu1'),
  yun: example('船', 'syun4'),
  yut: example('月', 'jyut6'),
  m: example('唔', 'm4'),
  ng: example('五', 'ng5'),
};

const finalExample = (final: string): FinalExample => ({
  final,
  example: FINAL_EXAMPLES[final]!,
});

export const FINAL_ROWS: FinalRow[] = [
  ...NUCLEI.map(({ nucleus, codas }) => ({
    vowel: nucleus,
    finals: codas.map((coda) => finalExample(nucleus + coda)),
  })),
  { vowel: '鼻音', finals: SYLLABIC_NASALS.map(finalExample) },
];

const CHART_INITIALS = INITIALS.map(({ initial }) => initial);
const CHART_FINALS = new Set(
  FINAL_ROWS.flatMap(({ finals }) => finals.map(({ final }) => final)),
);
const CHART_TONES = new Set(TONES.map(({ tone }) => String(tone)));

// Whether a syllable can be built from an initial, a final and a tone in
// 粵拼對照表 (with the empty initial for 無聲母).
export const isChartSyllable = (syllable: string): boolean => {
  if (syllable.length < 2) {
    return false;
  }
  const tone = syllable.slice(-1);
  if (!CHART_TONES.has(tone)) {
    return false;
  }
  const letters = syllable.slice(0, -1);
  return CHART_INITIALS.some(
    (initial) =>
      letters.startsWith(initial) &&
      CHART_FINALS.has(letters.slice(initial.length)),
  );
};
