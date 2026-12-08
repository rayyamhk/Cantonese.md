// What 粵拼對照表 teaches: the six tones, and the spellings that readers who
// speak Cantonese but have never written it usually get wrong. Every example
// is checked against to-jyutping, so a typo here fails the tests.

// An example character, and the syllable it is written as
export type CharacterSyllable = { character: string; syllable: string };

export type ToneExample = CharacterSyllable & { tone: number };

export type TrickySpelling = {
  label: string;
  tip: string;
  examples: CharacterSyllable[];
};

export const TONES: ToneExample[] = [
  { tone: 1, character: '詩', syllable: 'si1' },
  { tone: 2, character: '史', syllable: 'si2' },
  { tone: 3, character: '試', syllable: 'si3' },
  { tone: 4, character: '時', syllable: 'si4' },
  { tone: 5, character: '市', syllable: 'si5' },
  { tone: 6, character: '事', syllable: 'si6' },
];

export const TRICKY_SPELLINGS: TrickySpelling[] = [
  {
    label: 'z、c、s 定 j',
    tip: 'j 讀英文 y 嘅音，唔係 z。',
    examples: [
      { character: '之', syllable: 'zi1' },
      { character: '衣', syllable: 'ji1' },
      { character: '字', syllable: 'zi6' },
      { character: '二', syllable: 'ji6' },
    ],
  },
  {
    label: 'oe 定 eo',
    tip: 'eo 後面一定跟 i、n 或者 t，其他寫 oe。',
    examples: [
      { character: '靴', syllable: 'hoe1' },
      { character: '香', syllable: 'hoeng1' },
      { character: '出', syllable: 'ceot1' },
      { character: '水', syllable: 'seoi2' },
    ],
  },
  {
    label: 'yu',
    tip: 'yu、yun、yut 前面冇聲母就加 j，唔會寫 y。',
    examples: [
      { character: '魚', syllable: 'jyu4' },
      { character: '書', syllable: 'syu1' },
      { character: '月', syllable: 'jyut6' },
    ],
  },
  {
    label: 'aa 定 a',
    tip: '拖長嘅 a 寫 aa，短嘅寫 a。',
    examples: [
      { character: '三', syllable: 'saam1' },
      { character: '心', syllable: 'sam1' },
      { character: '街', syllable: 'gaai1' },
      { character: '雞', syllable: 'gai1' },
    ],
  },
  {
    label: '-p、-t、-k 結尾',
    tip: 'p 結尾合埋嘴，t 用舌尖頂住，k 用舌根頂住。',
    examples: [
      { character: '濕', syllable: 'sap1' },
      { character: '失', syllable: 'sat1' },
      { character: '塞', syllable: 'sak1' },
    ],
  },
];
