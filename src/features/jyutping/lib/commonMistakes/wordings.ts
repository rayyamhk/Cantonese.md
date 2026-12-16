// What the rules say about a sound, where more than one rule is about it. Each
// sound has one character that everyone knows, so that every rule, and the
// warm-up that reads them, names it the same.

// Sounds that people write another way, each with a character that reads it
const SOUNDS: Record<string, string> = {
  ai: '米',
  au: '口',
  ei: '飛',
  ek: '石',
  eng: '鏡',
  eoi: '水',
  eon: '春',
  eot: '出',
  i: '詩',
  ik: '色',
  ing: '英',
  m: '唔',
  ng: '五',
  o: '歌',
  ong: '方',
  ou: '高',
  ui: '杯',
  un: '門',
  ung: '風',
  ut: '活',
};

// Such as 「飛」嗰個音，寫 ei。
export const writeSound = (sound: string) =>
  `「${SOUNDS[sound]}」嗰個音，寫 ${sound}。`;

// Such as 「水」嗰個音寫 eoi，「杯」寫 ui。
export const tellSoundsApart = (sound: string, other: string) =>
  `「${SOUNDS[sound]}」嗰個音寫 ${sound}，「${SOUNDS[other]}」寫 ${other}。`;

// Where both letters of yu must be written, as in syu1 and jyu4
export const writeBothLetters = {
  yu: 'yu 係一個音，兩個字母都要寫。',
  jyu: 'j 同 yu 都要寫：jyu。',
};
