// What 粵拼對照表 teaches: the three parts of a syllable, each with an
// everyday example. Every example is checked against to-jyutping, and against
// the part it shows, so a typo here fails the tests. The colloquial finals eu,
// em, ep and oet are left out: no everyday character reads them, and LSHK's
// full chart, linked from 粵拼對照表, has them.

// An example character, and the syllable it is written as
export type CharacterSyllable = { character: string; syllable: string };

export type ToneExample = CharacterSyllable & { tone: number };

// No initial is the empty string, as in 鴉 aa1
export type InitialExample = { initial: string; example: CharacterSyllable };

export type FinalExample = { final: string; example: CharacterSyllable };

// The finals that start with one vowel, by their ending: none, -i, -u, -m,
// -n, -ng, -p, -t, -k. The last row is the syllabic nasals.
export type FinalRow = { vowel: string; finals: FinalExample[] };

const example = (character: string, syllable: string) => ({
  character,
  syllable,
});

// In LSHK's order, four to a row: the lips, the tongue tip, the back of the
// tongue, rounded, and the hissing sounds. No initial fills the gap.
export const INITIALS: InitialExample[] = [
  { initial: 'b', example: example('爸', 'baa1') },
  { initial: 'p', example: example('怕', 'paa3') },
  { initial: 'm', example: example('媽', 'maa1') },
  { initial: 'f', example: example('花', 'faa1') },
  { initial: 'd', example: example('打', 'daa2') },
  { initial: 't', example: example('他', 'taa1') },
  { initial: 'n', example: example('拿', 'naa4') },
  { initial: 'l', example: example('啦', 'laa1') },
  { initial: 'g', example: example('家', 'gaa1') },
  { initial: 'k', example: example('卡', 'kaa1') },
  { initial: 'ng', example: example('牙', 'ngaa4') },
  { initial: 'h', example: example('蝦', 'haa1') },
  { initial: 'gw', example: example('瓜', 'gwaa1') },
  { initial: 'kw', example: example('誇', 'kwaa1') },
  { initial: 'w', example: example('蛙', 'waa1') },
  { initial: '', example: example('鴉', 'aa1') },
  { initial: 'z', example: example('渣', 'zaa1') },
  { initial: 'c', example: example('茶', 'caa4') },
  { initial: 's', example: example('沙', 'saa1') },
  { initial: 'j', example: example('也', 'jaa5') },
];

const final = (
  name: string,
  character: string,
  syllable: string,
): FinalExample => ({ final: name, example: example(character, syllable) });

export const FINAL_ROWS: FinalRow[] = [
  {
    vowel: 'aa',
    finals: [
      final('aa', '家', 'gaa1'),
      final('aai', '街', 'gaai1'),
      final('aau', '交', 'gaau1'),
      final('aam', '三', 'saam1'),
      final('aan', '山', 'saan1'),
      final('aang', '生', 'saang1'),
      final('aap', '鴨', 'aap3'),
      final('aat', '八', 'baat3'),
      final('aak', '白', 'baak6'),
    ],
  },
  {
    vowel: 'a',
    finals: [
      final('ai', '雞', 'gai1'),
      final('au', '狗', 'gau2'),
      final('am', '心', 'sam1'),
      final('an', '新', 'san1'),
      final('ang', '燈', 'dang1'),
      final('ap', '濕', 'sap1'),
      final('at', '七', 'cat1'),
      final('ak', '北', 'bak1'),
    ],
  },
  {
    vowel: 'e',
    finals: [
      final('e', '車', 'ce1'),
      final('ei', '四', 'sei3'),
      final('eng', '鏡', 'geng3'),
      final('ek', '石', 'sek6'),
    ],
  },
  {
    vowel: 'i',
    finals: [
      final('i', '詩', 'si1'),
      final('iu', '笑', 'siu3'),
      final('im', '甜', 'tim4'),
      final('in', '天', 'tin1'),
      final('ing', '星', 'sing1'),
      final('ip', '接', 'zip3'),
      final('it', '熱', 'jit6'),
      final('ik', '色', 'sik1'),
    ],
  },
  {
    vowel: 'o',
    finals: [
      final('o', '歌', 'go1'),
      final('oi', '愛', 'oi3'),
      final('ou', '好', 'hou2'),
      final('on', '安', 'on1'),
      final('ong', '江', 'gong1'),
      final('ot', '渴', 'hot3'),
      final('ok', '學', 'hok6'),
    ],
  },
  {
    vowel: 'u',
    finals: [
      final('u', '夫', 'fu1'),
      final('ui', '杯', 'bui1'),
      final('un', '碗', 'wun2'),
      final('ung', '東', 'dung1'),
      final('ut', '活', 'wut6'),
      final('uk', '屋', 'uk1'),
    ],
  },
  {
    vowel: 'oe',
    finals: [
      final('oe', '靴', 'hoe1'),
      final('oeng', '香', 'hoeng1'),
      final('oek', '腳', 'goek3'),
    ],
  },
  {
    vowel: 'eo',
    finals: [
      final('eoi', '水', 'seoi2'),
      final('eon', '春', 'ceon1'),
      final('eot', '出', 'ceot1'),
    ],
  },
  {
    vowel: 'yu',
    finals: [
      final('yu', '書', 'syu1'),
      final('yun', '船', 'syun4'),
      final('yut', '月', 'jyut6'),
    ],
  },
  {
    vowel: '鼻音',
    finals: [final('m', '唔', 'm4'), final('ng', '五', 'ng5')],
  },
];

export const TONES: ToneExample[] = [
  { tone: 1, character: '詩', syllable: 'si1' },
  { tone: 2, character: '史', syllable: 'si2' },
  { tone: 3, character: '試', syllable: 'si3' },
  { tone: 4, character: '時', syllable: 'si4' },
  { tone: 5, character: '市', syllable: 'si5' },
  { tone: 6, character: '事', syllable: 'si6' },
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
