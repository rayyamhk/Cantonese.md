// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { contentTypes } from '@/configurations/registry';
import { entryHistory } from '@/lib/entryHistory';
import { main } from '@/scripts/generate-api';
import {
  createTemporaryDirectory,
  createTestEntries,
} from '@/tests/unit/mocks/entries';

// Where the site serves a content type's entry summaries, written out here so
// that a mistake in the addresses cannot change what is expected
const getApiPath = (outputDirectory: string, contentType: string) =>
  path.join(outputDirectory, 'api', `${contentType}.json`);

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

  it('should write an API file for each content type', () => {
    const { entries } = createTestEntries({ 賣魚佬沖涼: {}, 菠蘿雞: {} });
    const outputDirectory = createTemporaryDirectory();

    expect(main({ entries, outputDirectory })).toBe(0);

    contentTypes.forEach((contentType) => {
      const outputPath = getApiPath(outputDirectory, contentType);
      expect(fs.readFileSync(outputPath, 'utf8')).toBe(
        JSON.stringify(entries.list(contentType)),
      );
      expect(console.log).toHaveBeenCalledWith(
        `✅ Generated ${contentType} API at public/api/${contentType}.json`,
      );
    });
  });

  it('should keep the order of the fields in the API file', () => {
    const { entries } = createTestEntries({ 賣魚佬沖涼: {} });
    const outputDirectory = createTemporaryDirectory();

    main({ entries, outputDirectory });

    const outputPath = getApiPath(outputDirectory, 'idioms');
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
          contentType: 'idioms',
        },
      ]),
    );
  });

  it('should report every problem and write nothing when an entry is invalid', () => {
    const { entries, getRelativePath } = createTestEntries({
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
    const { entries, getRelativePath } = createTestEntries({
      賣魚佬沖涼: {},
      菠蘿雞: { content: '' },
    });
    const outputDirectory = createTemporaryDirectory();

    expect(main({ entries, outputDirectory, skipInvalid: true })).toBe(0);

    const outputPath = getApiPath(outputDirectory, 'idioms');
    const summaries = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
    expect(summaries).toEqual([
      expect.objectContaining({ fileName: '賣魚佬沖涼' }),
    ]);
    expect(console.error).toHaveBeenCalledWith(
      `❌ ${getRelativePath('菠蘿雞')}\n   The article is empty`,
    );
  });

  it('should report incomplete history and write nothing', () => {
    const { entries } = createTestEntries({ 賣魚佬沖涼: {} });
    const outputDirectory = createTemporaryDirectory();
    vi.spyOn(entryHistory, 'findProblem').mockReturnValue('No history');

    expect(main({ entries, outputDirectory })).toBe(1);

    expect(fs.existsSync(path.join(outputDirectory, 'api'))).toBe(false);
    expect(console.error).toHaveBeenCalledExactlyOnceWith('❌ No history');
  });

  it('should report incomplete history along with invalid entries', () => {
    const { entries, getRelativePath } = createTestEntries({
      菠蘿雞: { content: '' },
    });
    vi.spyOn(entryHistory, 'findProblem').mockReturnValue('No history');

    expect(main({ entries })).toBe(1);

    expect(console.error).toHaveBeenCalledWith('❌ No history');
    expect(console.error).toHaveBeenCalledWith(
      `❌ ${getRelativePath('菠蘿雞')}\n   The article is empty`,
    );
  });

  it('should report incomplete history but write the entries when asked to skip', () => {
    const { entries } = createTestEntries({ 賣魚佬沖涼: {} });
    const outputDirectory = createTemporaryDirectory();
    vi.spyOn(entryHistory, 'findProblem').mockReturnValue('No history');

    expect(main({ entries, outputDirectory, skipInvalid: true })).toBe(0);

    expect(fs.existsSync(getApiPath(outputDirectory, 'idioms'))).toBe(true);
    expect(console.error).toHaveBeenCalledExactlyOnceWith('❌ No history');
  });
});
