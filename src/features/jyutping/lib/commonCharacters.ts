// The common characters that 粵拼字梯 may show a syllable with, made from
// Unihan's kGradeLevel field (vendor/unihan/kGradeLevel.txt): the year of
// primary school in Hong Kong by which a pupil should know a character. It
// lists traditional characters only.

// The characters of each school year, year 1 first, each in the list's order
export type CommonCharacters = string[];

const YEARS = 6;

const LINE = /^U\+([0-9A-F]{4,6})\tkGradeLevel\t([1-6])$/;

// Throws when a line can't be read, naming it, or when no line has a character
export const commonCharacters = (list: string): CommonCharacters => {
  const years: CommonCharacters = Array.from({ length: YEARS }, () => '');
  let count = 0;

  list.split('\n').forEach((line, index) => {
    if (line === '' || line.startsWith('#')) {
      return;
    }
    const match = LINE.exec(line);
    if (!match) {
      throw new Error(`Line ${index + 1} is not a kGradeLevel line: ${line}`);
    }
    const [, codePoint = '', year = ''] = match;
    years[Number(year) - 1] += String.fromCodePoint(parseInt(codePoint, 16));
    count++;
  });

  if (count === 0) {
    throw new Error('The list has no characters');
  }
  return years;
};
