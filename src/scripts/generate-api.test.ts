// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { entryHistory } from '@/features/idioms/lib/entryHistory';
import {
  createTemporaryDirectory,
  createTestIdiomEntries,
} from '@/testing/mocks/idiomEntries';
import { main } from './generate-api';

// Where the site serves the idiom summaries, written out here so that a mistake
// in the addresses cannot change what is expected
const getApiPath = (outputDirectory: string) =>
  path.join(outputDirectory, 'api', 'idioms.json');

// A character list of the given rows, as rime-cantonese writes it, in a file
const writeCharacterList = (...rows: string[]) => {
  const listPath = path.join(createTemporaryDirectory(), 'char.csv');
  const header = 'char,jyutping,pron_rank,tone_var,literary_vernacular,comment';
  fs.writeFileSync(listPath, [header, ...rows, ''].join('\n'), 'utf8');
  return listPath;
};

// A copy of Unihan's kGradeLevel field of the given lines, in a file
const writeGradeList = (...lines: string[]) => {
  const listPath = path.join(createTemporaryDirectory(), 'kGradeLevel.txt');
  fs.writeFileSync(listPath, ['# Unihan', ...lines, ''].join('\n'), 'utf8');
  return listPath;
};

describe('main', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    // The result must not depend on the clone that the tests run in
    vi.spyOn(entryHistory, 'findProblem').mockReturnValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should write the API file of the idioms', () => {
    const { entries } = createTestIdiomEntries({ 賣魚佬沖涼: {}, 菠蘿雞: {} });
    const outputDirectory = createTemporaryDirectory();

    expect(main({ entries, outputDirectory })).toBe(0);

    expect(fs.readFileSync(getApiPath(outputDirectory), 'utf8')).toBe(
      JSON.stringify(entries.list()),
    );
    expect(console.log).toHaveBeenCalledWith(
      '✅ Generated idioms API at public/api/idioms.json',
    );
  });

  it('should keep the order of the fields in the API file', () => {
    const { entries } = createTestIdiomEntries({ 賣魚佬沖涼: {} });
    const outputDirectory = createTemporaryDirectory();

    main({ entries, outputDirectory });

    const outputPath = getApiPath(outputDirectory);
    expect(fs.readFileSync(outputPath, 'utf8')).toBe(
      JSON.stringify([
        {
          id: 'idiom0000000',
          term: '賣魚佬沖涼',
          termJyutping: 'jat1 jat1 jat1 jat1 jat1',
          answer: '答案',
          answerJyutping: 'daap3 on3',
          explanation: '解釋',
          contributors: [{ login: 'alice' }],
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
          fileName: '賣魚佬沖涼',
        },
      ]),
    );
  });

  it('should report every problem and write nothing when an entry is invalid', () => {
    const { entries, getRelativePath } = createTestIdiomEntries({
      賣魚佬沖涼: {},
      菠蘿雞: { termJyutping: 'invalid', content: '' },
    });
    const outputDirectory = createTemporaryDirectory();

    expect(main({ entries, outputDirectory })).toBe(1);

    expect(fs.existsSync(path.join(outputDirectory, 'api'))).toBe(false);
    expect(console.error).toHaveBeenCalledWith(
      [
        `❌ ${getRelativePath('菠蘿雞')}`,
        '   termJyutping: Invalid Jyutping format',
        '   The article is empty',
      ].join('\n'),
    );
  });

  it('should report problems but write the valid entries when asked to skip', () => {
    const { entries, getRelativePath } = createTestIdiomEntries({
      賣魚佬沖涼: {},
      菠蘿雞: { content: '' },
    });
    const outputDirectory = createTemporaryDirectory();

    expect(main({ entries, outputDirectory, skipInvalid: true })).toBe(0);

    const outputPath = getApiPath(outputDirectory);
    const summaries = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
    expect(summaries).toEqual([
      expect.objectContaining({ fileName: '賣魚佬沖涼' }),
    ]);
    expect(console.error).toHaveBeenCalledWith(
      `❌ ${getRelativePath('菠蘿雞')}\n   The article is empty`,
    );
  });

  it('should report incomplete history and write nothing', () => {
    const { entries } = createTestIdiomEntries({ 賣魚佬沖涼: {} });
    const outputDirectory = createTemporaryDirectory();
    vi.spyOn(entryHistory, 'findProblem').mockReturnValue('No history');

    expect(main({ entries, outputDirectory })).toBe(1);

    expect(fs.existsSync(path.join(outputDirectory, 'api'))).toBe(false);
    expect(console.error).toHaveBeenCalledExactlyOnceWith('❌ No history');
  });

  it('should report incomplete history along with invalid entries', () => {
    const { entries, getRelativePath } = createTestIdiomEntries({
      菠蘿雞: { content: '' },
    });
    vi.spyOn(entryHistory, 'findProblem').mockReturnValue('No history');

    expect(main({ entries })).toBe(1);

    expect(console.error).toHaveBeenCalledWith('❌ No history');
    expect(console.error).toHaveBeenCalledWith(
      `❌ ${getRelativePath('菠蘿雞')}\n   The article is empty`,
    );
  });

  it('should write the accepted readings from the character list', () => {
    const { entries } = createTestIdiomEntries({ 賣魚佬沖涼: {} });
    const outputDirectory = createTemporaryDirectory();
    const characterListPath = writeCharacterList(
      '你,nei5,預設,,,',
      '日,jat6,預設,,,',
      '日,mik6,罕見,,,',
    );

    expect(
      main({ entries, outputDirectory, characterListPath, additions: [] }),
    ).toBe(0);

    const readingsPath = path.join(
      outputDirectory,
      'api',
      'accepted-readings.json',
    );
    expect(JSON.parse(fs.readFileSync(readingsPath, 'utf8'))).toEqual({
      你: ['nei5'],
      日: ['jat6'],
    });
    expect(console.log).toHaveBeenCalledWith(
      '✅ Generated accepted readings at public/api/accepted-readings.json (2 characters)',
    );
  });

  it('should write the accepted readings from the copy of rime-cantonese by default', () => {
    const { entries } = createTestIdiomEntries({ 賣魚佬沖涼: {} });
    const outputDirectory = createTemporaryDirectory();

    expect(main({ entries, outputDirectory })).toBe(0);

    const readingsPath = path.join(
      outputDirectory,
      'api',
      'accepted-readings.json',
    );
    expect(JSON.parse(fs.readFileSync(readingsPath, 'utf8'))).toMatchObject({
      你: ['nei5'],
    });
  });

  it('should report a missing character list and write nothing', () => {
    const { entries } = createTestIdiomEntries({ 賣魚佬沖涼: {} });
    const outputDirectory = createTemporaryDirectory();
    const characterListPath = path.join(outputDirectory, 'char.csv');

    expect(main({ entries, outputDirectory, characterListPath })).toBe(1);

    expect(fs.existsSync(path.join(outputDirectory, 'api'))).toBe(false);
    expect(console.error).toHaveBeenCalledWith(
      `❌ Cannot read the character list at ${characterListPath}`,
    );
  });

  it('should report a character list it cannot read and write nothing', () => {
    const { entries } = createTestIdiomEntries({ 賣魚佬沖涼: {} });
    const outputDirectory = createTemporaryDirectory();
    const characterListPath = writeCharacterList('你,nei,預設,,,');

    expect(main({ entries, outputDirectory, characterListPath })).toBe(1);

    expect(fs.existsSync(path.join(outputDirectory, 'api'))).toBe(false);
    expect(console.error).toHaveBeenCalledWith(
      `❌ ${characterListPath}\n   Line 2 has a reading that is not Jyutping: nei`,
    );
  });

  it('should write the common characters from the grade list', () => {
    const { entries } = createTestIdiomEntries({ 賣魚佬沖涼: {} });
    const outputDirectory = createTemporaryDirectory();
    const gradeListPath = writeGradeList(
      'U+4E00\tkGradeLevel\t1',
      'U+58DE\tkGradeLevel\t2',
    );

    expect(main({ entries, outputDirectory, gradeListPath })).toBe(0);

    const charactersPath = path.join(
      outputDirectory,
      'api',
      'common-characters.json',
    );
    expect(JSON.parse(fs.readFileSync(charactersPath, 'utf8'))).toEqual([
      '一',
      '壞',
      '',
      '',
      '',
      '',
    ]);
    expect(console.log).toHaveBeenCalledWith(
      '✅ Generated common characters at public/api/common-characters.json (2 characters)',
    );
  });

  it('should write the common characters from the copy of Unihan by default', () => {
    const { entries } = createTestIdiomEntries({ 賣魚佬沖涼: {} });
    const outputDirectory = createTemporaryDirectory();

    expect(main({ entries, outputDirectory })).toBe(0);

    const charactersPath = path.join(
      outputDirectory,
      'api',
      'common-characters.json',
    );
    const years = JSON.parse(fs.readFileSync(charactersPath, 'utf8'));
    expect(years).toHaveLength(6);
    expect(years[1]).toContain('壞');
  });

  it('should report a missing grade list and write nothing', () => {
    const { entries } = createTestIdiomEntries({ 賣魚佬沖涼: {} });
    const outputDirectory = createTemporaryDirectory();
    const gradeListPath = path.join(outputDirectory, 'kGradeLevel.txt');

    expect(main({ entries, outputDirectory, gradeListPath })).toBe(1);

    expect(fs.existsSync(path.join(outputDirectory, 'api'))).toBe(false);
    expect(console.error).toHaveBeenCalledWith(
      `❌ Cannot read the grade list at ${gradeListPath}`,
    );
  });

  it('should report a grade list it cannot read and write nothing', () => {
    const { entries } = createTestIdiomEntries({ 賣魚佬沖涼: {} });
    const outputDirectory = createTemporaryDirectory();
    const gradeListPath = writeGradeList('U+4E00\tkGradeLevel\t7');

    expect(main({ entries, outputDirectory, gradeListPath })).toBe(1);

    expect(fs.existsSync(path.join(outputDirectory, 'api'))).toBe(false);
    expect(console.error).toHaveBeenCalledWith(
      `❌ ${gradeListPath}\n   Line 2 is not a kGradeLevel line: U+4E00\tkGradeLevel\t7`,
    );
  });

  it('should report incomplete history but write the entries when asked to skip', () => {
    const { entries } = createTestIdiomEntries({ 賣魚佬沖涼: {} });
    const outputDirectory = createTemporaryDirectory();
    vi.spyOn(entryHistory, 'findProblem').mockReturnValue('No history');

    expect(main({ entries, outputDirectory, skipInvalid: true })).toBe(0);

    expect(fs.existsSync(getApiPath(outputDirectory))).toBe(true);
    expect(console.error).toHaveBeenCalledExactlyOnceWith('❌ No history');
  });
});
