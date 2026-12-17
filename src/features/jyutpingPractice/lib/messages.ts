import { githubAddresses } from '@/lib/addresses';
import type { Mark, Phrase, Problem } from './jyutpingGame';

// An issue that says which reading looks wrong. What the reader typed is likely
// what they think is right, and they can change it before sending. A syllable
// they did not type is given as shown.
export const getReportUrl = ({ text, jyutping }: Phrase, marks: Mark[]) =>
  githubAddresses.newIssue({
    template: 'jyutping_error.md',
    title: `粵拼錯誤：${text}`,
    body: [
      `顯示嘅粵拼：${jyutping}，`,
      `正確嘅粵拼：${marks.map(({ typed, expected }) => typed || expected).join(' ')}，`,
      '出處：粵拼練習。',
    ].join('\n'),
  });

// Read out once answered: each wrong syllable, with its character and the
// right reading, since the syllables under the characters are not read out
export const announceResult = ({ text }: Phrase, marks: Mark[]) => {
  const characters = [...text];
  const wrongs = marks.flatMap((mark, index) =>
    mark.isRight
      ? []
      : [
          `「${characters[index]}」係 ${mark.expected}${mark.typed && `，唔係 ${mark.typed}`}。`,
        ],
  );
  return wrongs.length === 0 ? '答啱！' : `答錯！${wrongs.join('')}`;
};

// What keeps a field from holding a syllable, after the character it is under
const problemMessages: Record<Problem, string> = {
  empty: '未打粵拼',
  noTone: '未有聲調，喺尾加 1 至 6',
  badTone: '嘅聲調要係 1 至 6',
  stopTone: '粵拼冇 7、8、9 聲，寫 1、3、6',
  tooLong: '嘅粵拼最多 7 個字母',
  noLetters: '要先打字母，再打聲調',
  notLetters: '只可以打字母同聲調',
};

export const explainProblem = (character: string, problem: Problem) =>
  `「${character}」${problemMessages[problem]}`;
