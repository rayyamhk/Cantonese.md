// Server only

import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import type z from 'zod';
import type {
  BaseFrontmatter,
  Entry,
  EntryHistory,
  EntrySummary,
} from '@/features/entries/types';
import { sortEntries } from './entrySelection';

export type EntryProblem = {
  path: string; // Relative to the project root
  message: string;
};

type EntryFile = {
  fileName: string;
  path: string;
  frontmatter: Record<string, unknown>;
  content: string;
  messages: string[]; // Problems found in this file alone
};

type EntriesConfig<F extends BaseFrontmatter> = {
  directory: string; // Holds the Markdown files of one content type
  schema: z.ZodType<F>;
  fileNameField: keyof F & string; // The frontmatter field that the file name must equal
  getHistory: (filePath: string) => EntryHistory;
};

const toRelativePath = (absolutePath: string) =>
  path.relative(process.cwd(), absolutePath);

export const formatProblems = (problems: EntryProblem[]) =>
  [...Map.groupBy(problems, (problem) => problem.path)]
    .flatMap(([path, group]) => [
      `❌ ${path}`,
      ...group.map(({ message }) => `   ${message}`),
    ])
    .join('\n');

const findProblems = (
  files: EntryFile[],
  directory: string,
): EntryProblem[] => {
  const noEntries =
    files.length === 0
      ? [{ path: toRelativePath(directory), message: 'There are no entries' }]
      : [];

  const fileProblems = files.flatMap((file) => {
    const id = file.frontmatter['id'];
    const sameIdMessages = files
      .filter((other) => other !== file && id && other.frontmatter['id'] === id)
      .map((other) => `id: also used by ${toRelativePath(other.path)}`);

    return [...file.messages, ...sameIdMessages].map((message) => ({
      path: toRelativePath(file.path),
      message,
    }));
  });

  return [...noEntries, ...fileProblems];
};

// The entries of one content type, read from its folder of Markdown files
export const createEntries = <F extends BaseFrontmatter>({
  directory,
  schema,
  fileNameField,
  getHistory,
}: EntriesConfig<F>) => {
  const readEntryFile = (fileName: string): EntryFile => {
    const filePath = path.join(directory, `${fileName}.md`);
    const file = { fileName, path: filePath };
    const messages: string[] = [];

    let parsed;
    try {
      // Passing options skips the cache of gray-matter, which returns empty data
      // instead of throwing when the same malformed YAML is read again.
      parsed = matter(fs.readFileSync(filePath, 'utf8'), {});
    } catch (error) {
      const reason = error instanceof Error ? error.message.split('\n')[0] : '';
      messages.push(`Unable to read the frontmatter: ${reason}`);
      return { ...file, frontmatter: {}, content: '', messages };
    }

    const { data: frontmatter, content } = parsed;

    schema.safeParse(frontmatter).error?.issues.forEach((issue) => {
      messages.push([...issue.path, issue.message].join(': '));
    });

    const expectedFileName = frontmatter[fileNameField];
    if (typeof expectedFileName === 'string' && expectedFileName !== fileName) {
      messages.push(
        `${fileNameField}: "${expectedFileName}" does not match the file name`,
      );
    }

    if (content.trim().length === 0) {
      messages.push('The article is empty');
    }

    return { ...file, frontmatter, content, messages };
  };

  const fileNames = () => {
    if (!fs.existsSync(directory)) {
      return [];
    }

    return fs
      .readdirSync(directory)
      .filter((name) => name.endsWith('.md'))
      .map((name) => path.basename(name, '.md'));
  };

  // Nothing is cached, so an edited file shows up the next time a page loads.
  const read = () => {
    const files = fileNames().map(readEntryFile);
    return { files, problems: findProblems(files, directory) };
  };

  const toSummary = (file: EntryFile): EntrySummary<F> => ({
    ...schema.parse(file.frontmatter),
    ...getHistory(file.path),
    fileName: file.fileName,
  });

  return {
    fileNames,

    problems: () => read().problems,

    get: (fileName: string): Entry<F> | undefined => {
      const { files, problems } = read();
      const file = files.find((file) => file.fileName === fileName);

      if (!file) {
        return undefined;
      }

      const fileProblems = problems.filter(
        ({ path }) => path === toRelativePath(file.path),
      );

      if (fileProblems.length > 0) {
        throw new Error(`Invalid entry\n${formatProblems(fileProblems)}`);
      }

      return { ...toSummary(file), content: file.content };
    },

    // Newest first
    list: ({ skipInvalid = false } = {}): EntrySummary<F>[] => {
      const { files, problems } = read();

      if (problems.length > 0 && !skipInvalid) {
        throw new Error(`Invalid entries\n${formatProblems(problems)}`);
      }

      const invalidPaths = new Set(problems.map(({ path }) => path));

      const summaries = files
        .filter((file) => !invalidPaths.has(toRelativePath(file.path)))
        .map(toSummary);

      return sortEntries(summaries, 'newest');
    },
  };
};

export type Entries<F extends BaseFrontmatter = BaseFrontmatter> = ReturnType<
  typeof createEntries<F>
>;
