import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { onTestFinished } from 'vitest';
import { createEntries } from '@/features/idioms/lib/entries';
import { IdiomFrontmatterSchema } from '@/features/idioms/lib/idiomSchema';
import type { EntryHistory } from '@/features/idioms/lib/types';

type TestIdiom = {
  id?: string;
  term?: string;
  termJyutping?: string;
  content?: string;
  createdAt?: string;
  updatedAt?: string;
};

export const createTemporaryDirectory = () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'cantonese-md-'));
  onTestFinished(() => fs.rmSync(directory, { recursive: true }));
  return directory;
};

// Writes each idiom to a real Markdown file, keyed by file name.
// An idiom is valid unless the test overrides one of its fields.
export const createTestEntries = (idioms: Record<string, TestIdiom>) => {
  const directory = createTemporaryDirectory();
  const histories = new Map<string, EntryHistory>();
  let idiomCount = 0;

  const getFilePath = (fileName: string) =>
    path.join(directory, 'idioms', `${fileName}.md`);

  const writeFile = (name: string, text: string) =>
    fs.writeFileSync(path.join(directory, 'idioms', name), text, 'utf8');

  const writeIdiom = (fileName: string, idiom: TestIdiom) => {
    const {
      id = `idiom${idiomCount}`.padEnd(12, '0'),
      term = fileName,
      // One syllable per Chinese character, as the schema requires
      termJyutping = (term.match(/\p{Script=Han}/gu) ?? [])
        .map(() => 'jat1')
        .join(' '),
      content = '內容',
      createdAt = '2026-01-01T00:00:00.000Z',
      updatedAt = createdAt,
    } = idiom;

    idiomCount += 1;
    histories.set(getFilePath(fileName), {
      contributors: [{ login: 'alice' }],
      createdAt,
      updatedAt,
    });
    writeFile(
      `${fileName}.md`,
      `---
id: ${id}
term: ${term}
termJyutping: ${termJyutping}
answer: 答案
answerJyutping: daap3 on3
explanation: 解釋
---
${content}`,
    );
  };

  fs.mkdirSync(path.join(directory, 'idioms'));
  Object.entries(idioms).forEach(([fileName, idiom]) =>
    writeIdiom(fileName, idiom),
  );

  const entries = createEntries({
    directory: path.join(directory, 'idioms'),
    schema: IdiomFrontmatterSchema,
    fileNameField: 'term',
    getHistory: (filePath) => histories.get(filePath)!,
  });

  return {
    entries,
    writeFile,
    writeIdiom,
    deleteFolder: () => fs.rmdirSync(path.join(directory, 'idioms')),
    deleteIdiom: (fileName: string) => fs.rmSync(getFilePath(fileName)),
    getRelativePath: (fileName: string) =>
      path.relative(process.cwd(), getFilePath(fileName)),
  };
};
