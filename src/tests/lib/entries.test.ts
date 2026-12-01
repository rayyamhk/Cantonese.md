// @vitest-environment node

import { describe, expect, it } from 'vitest';
import { formatProblems } from '@/lib/entries';
import { templateProviders } from '@/configurations/templateProviders';
import { createTestEntries } from '@/tests/mocks/entries';

const MALFORMED_YAML = '---\nterm: "unclosed\n---\n內容';

describe('get', () => {
  it('should return an entry with its history, search text and article', () => {
    const { entries } = createTestEntries({
      賣魚佬沖涼: { content: '# 賣魚佬沖涼' },
    });

    expect(entries.get('idioms', '賣魚佬沖涼')).toEqual({
      id: 'idiom0000000',
      term: '賣魚佬沖涼',
      termJyutping: 'jat1 ji6',
      answer: '答案',
      answerJyutping: 'daap3 on3',
      explanation: '解釋',
      contributors: [{ login: 'alice' }],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      searchText: '賣魚佬沖涼答案',
      searchJyutping: 'jat1 ji6 daap3 on3',
      fileName: '賣魚佬沖涼',
      contentType: 'idioms',
      content: '# 賣魚佬沖涼',
    });
  });

  it('should return undefined when there is no such file', () => {
    const { entries } = createTestEntries({ 菠蘿雞: {} });
    expect(entries.get('idioms', '賣魚佬沖涼')).toBeUndefined();
  });

  it('should only throw for the entry that has problems', () => {
    const { entries } = createTestEntries({
      菠蘿雞: {},
      賣魚佬沖涼: { termJyutping: 'invalid' },
    });

    expect(entries.get('idioms', '菠蘿雞')).toBeDefined();
    expect(() => entries.get('idioms', '賣魚佬沖涼')).toThrow(
      'termJyutping: Invalid Jyutping format',
    );
  });

  it('should throw for both entries that share an id', () => {
    const { entries } = createTestEntries({
      菠蘿雞: { id: 'aaaaaaaaaaaa' },
      賣魚佬沖涼: { id: 'aaaaaaaaaaaa' },
    });

    expect(() => entries.get('idioms', '菠蘿雞')).toThrow('id: also used by');
    expect(() => entries.get('idioms', '賣魚佬沖涼')).toThrow(
      'id: also used by',
    );
  });

  it('should see files that were edited, added or deleted since the last read', () => {
    const { entries, writeIdiom, deleteIdiom } = createTestEntries({
      菠蘿雞: { content: '舊內容' },
    });
    expect(entries.get('idioms', '菠蘿雞')?.content).toBe('舊內容');

    writeIdiom('菠蘿雞', { content: '新內容' });
    expect(entries.get('idioms', '菠蘿雞')?.content).toBe('新內容');

    writeIdiom('賣魚佬沖涼', {});
    expect(entries.get('idioms', '賣魚佬沖涼')).toBeDefined();

    deleteIdiom('賣魚佬沖涼');
    expect(entries.get('idioms', '賣魚佬沖涼')).toBeUndefined();
  });
});

describe('list', () => {
  it('should return summaries without articles, newest first', () => {
    const { entries } = createTestEntries({
      甲: { createdAt: '2026-01-02T00:00:00.000Z' },
      乙: { createdAt: '2026-01-03T00:00:00.000Z' },
      // Later than 乙 as text, but earlier as a point in time
      丙: { createdAt: '2026-01-03T01:00:00.000+08:00' },
    });
    const summaries = entries.list('idioms');

    expect(summaries.map(({ fileName }) => fileName)).toEqual([
      '乙',
      '丙',
      '甲',
    ]);
    expect(summaries.every((summary) => !('content' in summary))).toBe(true);
  });

  it('should throw when any entry has problems', () => {
    const { entries } = createTestEntries({
      菠蘿雞: {},
      賣魚佬沖涼: { content: '' },
    });
    expect(() => entries.list('idioms')).toThrow('The article is empty');
  });

  it('should leave out entries with problems when asked to', () => {
    const { entries } = createTestEntries({
      菠蘿雞: {},
      賣魚佬沖涼: { content: '' },
    });
    const summaries = entries.list('idioms', { skipInvalid: true });

    expect(summaries.map(({ fileName }) => fileName)).toEqual(['菠蘿雞']);
  });
});

describe('fileNames', () => {
  it('should include entries with problems but not other files', () => {
    const { entries, writeFile } = createTestEntries({
      賣魚佬沖涼: { content: '' },
    });
    writeFile('菠蘿雞.md.backup', '');

    expect(entries.fileNames('idioms')).toEqual(['賣魚佬沖涼']);
  });

  it('should be empty for a content type without a folder', () => {
    const { entries, deleteFolder } = createTestEntries({});
    deleteFolder();

    expect(entries.fileNames('idioms')).toEqual([]);
  });
});

describe('problems', () => {
  const getMessages = ({
    entries,
  }: Pick<ReturnType<typeof createTestEntries>, 'entries'>) =>
    entries.problems().map(({ message }) => message);

  it('should be empty when every entry is valid', () => {
    expect(
      getMessages(createTestEntries({ 菠蘿雞: {}, 賣魚佬沖涼: {} })),
    ).toEqual([]);
  });

  it('should report frontmatter that does not satisfy the schema', () => {
    expect(getMessages(createTestEntries({ 菠蘿雞: { id: 'short' } }))).toEqual(
      ['id: Invalid ID format'],
    );
  });

  it('should report a file name that does not match the term', () => {
    expect(
      getMessages(createTestEntries({ 菠蘿雞: { term: '賣魚佬沖涼' } })),
    ).toEqual(['term: "賣魚佬沖涼" does not match the file name']);
  });

  it('should report an empty article', () => {
    expect(
      getMessages(createTestEntries({ 菠蘿雞: { content: '\n \n' } })),
    ).toEqual(['The article is empty']);
  });

  it('should report a shared id on both entries', () => {
    const testEntries = createTestEntries({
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

  it('should report a content type without entries', () => {
    expect(getMessages(createTestEntries({}))).toEqual([
      'There are no entries',
    ]);
  });

  it('should report malformed YAML every time it is read', () => {
    const testEntries = createTestEntries({ 菠蘿雞: {} });
    testEntries.writeFile('賣魚佬沖涼.md', MALFORMED_YAML);
    const message = expect.stringMatching(/^Unable to read the frontmatter: ./);

    expect(getMessages(testEntries)).toEqual([message]);
    expect(getMessages(testEntries)).toEqual([message]);
  });

  it('should report a new file from the template as a draft', () => {
    const testEntries = createTestEntries({ 菠蘿雞: {} });
    testEntries.writeFile(
      '賣魚佬沖涼.md',
      templateProviders.idioms.generateTemplate(),
    );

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
    const testEntries = createTestEntries({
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
        { contentType: 'idioms', path: 'a.md', message: 'one' },
        { contentType: 'idioms', path: 'b.md', message: 'two' },
        { contentType: 'idioms', path: 'a.md', message: 'three' },
      ]),
    ).toBe('❌ a.md\n   one\n   three\n❌ b.md\n   two');
  });
});
