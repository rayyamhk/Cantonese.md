// The warm-up of 粵拼練習: lessons in three levels, each with surnames of Hong
// Kong that show it. Readers know how their surnames are
// spelt in English, so each question is about how 粵拼 differs.

import {
  explainSyllable,
  tellSoundsApart,
  writeBothLetters,
} from '@/features/jyutping/lib/commonMistakes';
import { TONES } from '@/features/jyutping/lib/syllableParts';
import { sample } from '@/lib/sample';
import { startRoundOf, type Phrase, type Round } from './jyutpingGame';

type Surname = {
  character: string;
  spelling: string; // The usual one in Hong Kong
  syllable: string;
};

export type Lesson = {
  tip: string; // Before the answer, which it must not give away
  takeaway: string; // Once answered
  surnames: Surname[];
  // What the common mistakes say of the sounds it teaches, in their words,
  // where it says no more than they do
  rules?: string[];
};

// Such as 陳 Chan can4, 蔡 Choi coi3
const surnames = (list: string): Surname[] =>
  list.split(', ').map((surname) => {
    const [character, spelling, syllable] = surname.split(' ');
    return {
      character: character!,
      spelling: spelling!,
      syllable: syllable!,
    };
  });

// A tone, with its character and how it sounds, such as 高而平 for 1
const tone = (number: number, sound: string, list: string): Lesson => {
  const { character } = TONES.find((example) => example.tone === number)!;
  return {
    tip: '串法一樣，淨係揀聲調：似下面邊個字？',
    takeaway: `第 ${number} 聲：同「${character}」一樣，${sound}。`,
    surnames: surnames(list),
  };
};

const spelling = (tip: string, list: string): Lesson => ({
  tip,
  takeaway: tip,
  surnames: surnames(list),
});

// What the common mistakes say of letters written as people often write them,
// such as yip6 for jip6
const ruleOf = (typed: string, right: string) =>
  explainSyllable(typed, right)
    .letters.map(({ explanation }) => explanation)
    .join('');

// A lesson that says what the rules say of these letters, in their words
const ruleLesson = (
  examples: [typed: string, right: string][],
  list: string,
): Lesson => {
  const rules = examples.map(([typed, right]) => ruleOf(typed, right));
  return { ...spelling(rules.join(''), list), rules };
};

// Each reading is the only one of its character in the syllable dictionary.
// Where a lesson has two answers, such as c and z, its surnames take turns, as
// the first few are shown once one is answered.
export const lessons = {
  // Spelt the same, so that only the tone is new. One for each tone, in order.
  easy: [
    tone(1, '高而平', '方 Fong fong1, 蕭 Siu siu1, 溫 Wan wan1'),
    tone(2, '升到高', '孔 Hung hung2, 冼 Sin sin2'),
    tone(3, '中而平', '宋 Sung sung3, 霍 Fok fok3, 薛 Sit sit3'),
    tone(
      4,
      '最低',
      '林 Lam lam4, 何 Ho ho4, 黃 Wong wong4, 劉 Lau lau4, 羅 Lo lo4, 吳 Ng ng4, 王 Wong wong4, 洪 Hung hung4, 黎 Lai lai4, 馮 Fung fung4, 胡 Wu wu4',
    ),
    tone(5, '升到中', '伍 Ng ng5, 尹 Wan wan5'),
    tone(
      6,
      '低而平',
      '賀 Ho ho6, 麥 Mak mak6, 項 Hong hong6, 莫 Mok mok6, 陸 Luk luk6',
    ),
  ],
  // One change of spelling
  medium: [
    spelling(
      '粵拼冇 ch 同 ts：噴氣寫 c，唔噴氣寫 z。',
      '陳 Chan can4, 趙 Chiu ziu6, 蔡 Choi coi3, 謝 Tse ze6, 程 Ching cing4, 鍾 Chung zung1, 鄭 Cheng zeng6',
    ),
    ruleLesson([['yip6', 'jip6']], '葉 Yip jip6, 邱 Yau jau1, 翁 Yung jung1'),
    ruleLesson(
      [
        ['kong1', 'gong1'],
        ['tang6', 'dang6'],
        ['kwok3', 'gwok3'],
      ],
      '江 Kong gong1, 鄧 Tang dang6, 郭 Kwok gwok3, 甘 Kam gam1',
    ),
    ruleLesson(
      [
        ['lee5', 'lei5'],
        ['poon1', 'pun1'],
        ['shek6', 'sek6'],
      ],
      '李 Lee lei5, 潘 Poon pun1, 石 Shek sek6',
    ),
    ruleLesson(
      [
        ['tam4', 'taam4'],
        ['ma5', 'maa5'],
      ],
      '馬 Ma maa5, 譚 Tam taam4, 彭 Pang paang4, 賴 Lai laai6',
    ),
    // And the o of 歌 go1, which they take it for
    ruleLesson(
      [
        ['so1', 'sou1'],
        ['gou1', 'go1'],
      ],
      '蘇 So sou1, 盧 Lo lou4, 陶 To tou4, 毛 Mo mou4',
    ),
  ],
  // A sound that English has no letters for, or two changes at once
  hard: [
    spelling(
      '「香」嗰個音寫 oe：oeng、oek。',
      '張 Cheung zoeng1, 梁 Leung loeng4, 楊 Yeung joeng4, 卓 Cheuk coek3, 蔣 Tseung zoeng2',
    ),
    // In the words of the rules, though not a lesson of rules, as some of its
    // surnames also need ch or ts changed
    spelling(
      `${tellSoundsApart('eoi', 'ui')}${tellSoundsApart('eon', 'un')}`,
      '徐 Tsui ceoi4, 許 Hui heoi2, 秦 Chun ceon4, 呂 Lui leoi5, 雷 Lui leoi4, 崔 Chui ceoi1',
    ),
    // Likewise, as 朱 Chu also needs its ch changed
    spelling(
      `${writeBothLetters.yu}${writeBothLetters.jyu}`,
      '朱 Chu zyu1, 余 Yu jyu4, 袁 Yuen jyun4, 孫 Suen syun1',
    ),
    spelling(
      '今次聲母同韻母都要改，諗下之前學過嘅。',
      '周 Chow zau1, 關 Kwan gwaan1, 高 Ko gou1, 戴 Tai daai3, 杜 To dou6, 古 Koo gu2, 曹 Tso cou4, 白 Pak baak6, 包 Pau baau1, 簡 Kan gaan2',
    ),
  ],
};

// How many questions a warm-up asks of each level, the easiest first
const plan = [
  { level: 'easy', count: 3 },
  { level: 'medium', count: 4 },
  { level: 'hard', count: 3 },
] as const;

// Each question is about a lesson of its own, so that each teaches another
// thing, and another warm-up brings other lessons
const pickSurnames = (random: () => number): Phrase[] =>
  plan
    .flatMap(({ level, count }) => sample(lessons[level], count, random))
    .flatMap(({ surnames }) => sample(surnames, 1, random))
    .map(({ character, syllable }) => ({
      text: character,
      jyutping: syllable,
    }));

// A round of 粵拼練習 that asks about surnames, from easy to hard
export const startWarmUp = (random = Math.random): Round =>
  startRoundOf(pickSurnames(random));

// Enough to show a pattern in one line
const MAX_OTHERS = 3;

// What a question of the warm-up shows besides the surname
export type Teaching = Pick<Lesson, 'tip' | 'takeaway'> & {
  spelling: string;
  others: string; // Other surnames of the lesson, such as 蔡 coi3、趙 ziu6
};

// No surname is in two lessons
export const teachingOf = ({ text }: Phrase): Teaching => {
  const { tip, takeaway, surnames } = Object.values(lessons)
    .flat()
    .find(({ surnames }) =>
      surnames.some(({ character }) => character === text),
    )!;
  return {
    tip,
    takeaway,
    spelling: surnames.find(({ character }) => character === text)!.spelling,
    others: surnames
      .filter(({ character }) => character !== text)
      .slice(0, MAX_OTHERS)
      .map(({ character, syllable }) => `${character} ${syllable}`)
      .join('、'),
  };
};
