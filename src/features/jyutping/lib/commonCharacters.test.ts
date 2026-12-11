// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { commonCharacters } from './commonCharacters';

// A copy of the field of the given lines, with a header as Unihan writes it
const gradeList = (...lines: string[]) =>
  ['# Unihan_DictionaryLikeData.txt', '#', ...lines, ''].join('\n');

describe('commonCharacters', () => {
  it('should give the characters of each school year, in the order of the list', () => {
    const list = gradeList(
      'U+4E00\tkGradeLevel\t1',
      'U+4E01\tkGradeLevel\t2',
      'U+4E03\tkGradeLevel\t1',
      'U+58DE\tkGradeLevel\t6',
    );

    expect(commonCharacters(list)).toEqual(['一七', '丁', '', '', '', '壞']);
  });

  it('should read a character past the basic plane', () => {
    expect(commonCharacters(gradeList('U+20000\tkGradeLevel\t3'))[2]).toBe(
      '𠀀',
    );
  });

  it.each([
    ['another field', 'U+4E00\tkCangjie\tM'],
    ['a year past 6', 'U+4E00\tkGradeLevel\t7'],
    ['no code point', 'kGradeLevel\t1'],
    ['spaces for tabs', 'U+4E00 kGradeLevel 1'],
  ])('should refuse a line with %s, naming it', (_, line) => {
    expect(() => commonCharacters(gradeList(line))).toThrow(
      `Line 3 is not a kGradeLevel line: ${line}`,
    );
  });

  it('should refuse a list without characters', () => {
    expect(() => commonCharacters(gradeList())).toThrow(
      'The list has no characters',
    );
  });
});

describe('the copied grades of Unihan', () => {
  const list = fs.readFileSync(
    path.join(process.cwd(), 'vendor/unihan/kGradeLevel.txt'),
    'utf8',
  );
  const years = commonCharacters(list);

  it('should give six years and every character of the copy', () => {
    expect(years).toHaveLength(6);
    expect([...years.join('')]).toHaveLength(2632);
  });

  it('should hold traditional characters, and not their simplified forms', () => {
    expect(years[1]).toContain('壞');
    expect(years.join('')).not.toContain('坏');
  });
});
