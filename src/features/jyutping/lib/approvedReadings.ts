// Readings in the entries that no source gives, and that a person has checked.
// The check of the entries fails on any other, and on one here that no entry
// uses any more. 粵拼Ladder and 粵拼Wordle don't accept them.

export type ApprovedReading = {
  character: string;
  reading: string; // Holds for the character in every entry
  entry: string; // One that uses it, by the name of its file
  reason: string; // Why it is right, with where it was looked up
};

export const approvedReadings: ApprovedReading[] = [
  {
    character: '婆',
    reading: 'po2',
    entry: '番鬼婆大肚',
    reason: 'A changed tone of po4: 粵典 has 鬼婆 gwai2 po2',
  },
  {
    character: '篋',
    reading: 'gip1',
    entry: '冇耳藤篋',
    reason: '粵典 has it for a suitcase, also written 喼. haap6 is literary.',
  },
  {
    character: '掕',
    reading: 'lang3',
    entry: '冬前臘鴨',
    reason: '粵典 has it for one thing joined to another',
  },
  {
    character: '列',
    reading: 'laat6',
    entry: '大花臉抹眼淚',
    reason: '粵典 has 離行離迾 lei4 hong4 lei4 laat6, where 列 stands for 迾',
  },
  {
    character: '輕',
    reading: 'heng1',
    entry: '紙紮下巴',
    reason: '粵典 has 口輕輕 hau2 heng1 heng1',
  },
  {
    character: '啃',
    reading: 'kang2',
    entry: '豬頭骨',
    reason: 'CC-CANTO has it beside hang2',
  },
  {
    character: '鋪',
    reading: 'pou2',
    entry: '棺材鋪拜神',
    reason: '粵典 has 棺材舖 gun1 coi4 pou2, where 舖 is the same word',
  },
];
