// @vitest-environment node

import { describe, expect, it } from 'vitest';
import { toTemplate } from '@/scripts/generate-content';
import { createTestIdiomEntries } from '@/testing/mocks/idiomEntries';
import { formatProblems } from './entries';
import { idiomTemplate } from './idiomTemplate';

const MALFORMED_YAML = '---\nterm: "unclosed\n---\n內容';

describe('get', () => {
  it('should return an entry with its history and article', () => {
    const { entries } = createTestIdiomEntries({
      賣魚佬沖涼: { content: '# 賣魚佬沖涼' },
    });

    expect(entries.get('賣魚佬沖涼')).toEqual({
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
      content: '# 賣魚佬沖涼',
    });
  });

  it('should return undefined when there is no such file', () => {
    const { entries } = createTestIdiomEntries({ 菠蘿雞: {} });
    expect(entries.get('賣魚佬沖涼')).toBeUndefined();
  });

  it('should only throw for the entry that has problems', () => {
    const { entries } = createTestIdiomEntries({
      菠蘿雞: {},
      賣魚佬沖涼: { termJyutping: 'invalid' },
    });

    expect(entries.get('菠蘿雞')).toBeDefined();
    expect(() => entries.get('賣魚佬沖涼')).toThrow(
      'termJyutping: Invalid Jyutping format',
    );
  });

  it('should throw for both entries that share an id', () => {
    const { entries } = createTestIdiomEntries({
      菠蘿雞: { id: 'aaaaaaaaaaaa' },
      賣魚佬沖涼: { id: 'aaaaaaaaaaaa' },
    });

    expect(() => entries.get('菠蘿雞')).toThrow('id: also used by');
    expect(() => entries.get('賣魚佬沖涼')).toThrow('id: also used by');
  });

  it('should see files that were edited, added or deleted since the last read', () => {
    const { entries, writeIdiom, deleteIdiom } = createTestIdiomEntries({
      菠蘿雞: { content: '舊內容' },
    });
    expect(entries.get('菠蘿雞')?.content).toBe('舊內容');

    writeIdiom('菠蘿雞', { content: '新內容' });
    expect(entries.get('菠蘿雞')?.content).toBe('新內容');

    writeIdiom('賣魚佬沖涼', {});
    expect(entries.get('賣魚佬沖涼')).toBeDefined();

    deleteIdiom('賣魚佬沖涼');
    expect(entries.get('賣魚佬沖涼')).toBeUndefined();
  });
});

describe('list', () => {
  it('should return summaries without articles, newest first', () => {
    const { entries } = createTestIdiomEntries({
      甲: { createdAt: '2026-01-02T00:00:00.000Z' },
      乙: { createdAt: '2026-01-03T00:00:00.000Z' },
      // Later than 乙 as text, but earlier as a point in time
      丙: { createdAt: '2026-01-03T01:00:00.000+08:00' },
    });
    const summaries = entries.list();

    expect(summaries.map(({ fileName }) => fileName)).toEqual([
      '乙',
      '丙',
      '甲',
    ]);
    expect(summaries.every((summary) => !('content' in summary))).toBe(true);
  });

  it('should throw when any entry has problems', () => {
    const { entries } = createTestIdiomEntries({
      菠蘿雞: {},
      賣魚佬沖涼: { content: '' },
    });
    expect(() => entries.list()).toThrow('The article is empty');
  });

  it('should leave out entries with problems when asked to', () => {
    const { entries } = createTestIdiomEntries({
      菠蘿雞: {},
      賣魚佬沖涼: { content: '' },
    });
    const summaries = entries.list({ skipInvalid: true });

    expect(summaries.map(({ fileName }) => fileName)).toEqual(['菠蘿雞']);
  });
});

describe('fileNames', () => {
  it('should include entries with problems but not other files', () => {
    const { entries, writeFile } = createTestIdiomEntries({
      賣魚佬沖涼: { content: '' },
    });
    writeFile('菠蘿雞.md.backup', '');

    expect(entries.fileNames()).toEqual(['賣魚佬沖涼']);
  });

  it('should be empty without a folder', () => {
    const { entries, deleteFolder } = createTestIdiomEntries({});
    deleteFolder();

    expect(entries.fileNames()).toEqual([]);
  });
});

describe('problems', () => {
  const getMessages = ({
    entries,
  }: Pick<ReturnType<typeof createTestIdiomEntries>, 'entries'>) =>
    entries.problems().map(({ message }) => message);

  it('should be empty when every entry is valid', () => {
    expect(
      getMessages(createTestIdiomEntries({ 菠蘿雞: {}, 賣魚佬沖涼: {} })),
    ).toEqual([]);
  });

  it('should report frontmatter that does not satisfy the schema', () => {
    expect(
      getMessages(createTestIdiomEntries({ 菠蘿雞: { id: 'short' } })),
    ).toEqual(['id: Invalid ID format']);
  });

  it('should report a file name that does not match the term', () => {
    expect(
      getMessages(createTestIdiomEntries({ 菠蘿雞: { term: '賣魚佬沖涼' } })),
    ).toEqual(['term: "賣魚佬沖涼" does not match the file name']);
  });

  it('should report an empty article', () => {
    expect(
      getMessages(createTestIdiomEntries({ 菠蘿雞: { content: '\n \n' } })),
    ).toEqual(['The article is empty']);
  });

  it('should report a shared id on both entries', () => {
    const testEntries = createTestIdiomEntries({
      菠蘿雞: { id: 'aaaaaaaaaaaa' },
      賣魚佬沖涼: { id: 'aaaaaaaaaaaa' },
    });
    const { getRelativePath } = testEntries;

    expect(getMessages(testEntries).toSorted()).toEqual(
      [
        `id: also used by ${getRelativePath('菠蘿雞')}`,
        `id: also used by ${getRelativePath('賣魚佬沖涼')}`,
      ].toSorted(),
    );
  });

  it('should report a folder without entries', () => {
    expect(getMessages(createTestIdiomEntries({}))).toEqual([
      'There are no entries',
    ]);
  });

  it('should report malformed YAML every time it is read', () => {
    const testEntries = createTestIdiomEntries({ 菠蘿雞: {} });
    testEntries.writeFile('賣魚佬沖涼.md', MALFORMED_YAML);
    const message = expect.stringMatching(/^Unable to read the frontmatter: ./);

    expect(getMessages(testEntries)).toEqual([message]);
    expect(getMessages(testEntries)).toEqual([message]);
  });

  it('should report a new file from the template as a draft', () => {
    const testEntries = createTestIdiomEntries({ 菠蘿雞: {} });
    testEntries.writeFile('賣魚佬沖涼.md', toTemplate(idiomTemplate));

    expect(getMessages(testEntries)).toEqual([
      'term: Invalid input: expected string, received null',
      'termJyutping: Invalid input: expected string, received null',
      'answer: Invalid input: expected string, received null',
      'answerJyutping: Invalid input: expected string, received null',
      'explanation: Invalid input: expected string, received null',
      'The article is empty',
    ]);
  });

  it('should report every problem at once', () => {
    const testEntries = createTestIdiomEntries({
      菠蘿雞: { term: '賣魚佬沖涼', termJyutping: 'invalid', content: '' },
    });

    expect(getMessages(testEntries)).toEqual([
      'termJyutping: Invalid Jyutping format',
      'term: "賣魚佬沖涼" does not match the file name',
      'The article is empty',
    ]);
  });
});

describe('formatProblems', () => {
  it('should group problems by file', () => {
    expect(
      formatProblems([
        { path: 'a.md', message: 'one' },
        { path: 'b.md', message: 'two' },
        { path: 'a.md', message: 'three' },
      ]),
    ).toBe('❌ a.md\n   one\n   three\n❌ b.md\n   two');
  });
});
