// Server only

import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import {
  contentRegistry,
  contentTypes,
  type ContentType,
} from '@/configurations/registry';
import { searchProviders } from '@/configurations/searchProviders';
import type {
  Entry,
  EntrySummary,
  Frontmatter,
  GitMetadata,
} from '@/configurations/types';
import { getEntryHistory } from './entryHistory';

export type EntryProblem = {
  contentType: ContentType;
  path: string; // Relative to the project root
  message: string;
};

type EntryFile = {
  contentType: ContentType;
  fileName: string;
  path: string;
  frontmatter: Record<string, unknown>;
  content: string;
  messages: string[]; // Problems found in this file alone
};

type EntriesConfig = {
  directory: string; // Holds one folder of Markdown files per content type
  getHistory: (filePath: string) => GitMetadata;
};

const getContentsDirectory = () => path.join(process.cwd(), 'src', 'contents');

const toRelativePath = (absolutePath: string) =>
  path.relative(process.cwd(), absolutePath);

export const getEntryFilePath = (contentType: ContentType, fileName: string) =>
  path.join(getContentsDirectory(), contentType, `${fileName}.md`);

export const formatProblems = (problems: EntryProblem[]) =>
  [...Map.groupBy(problems, (problem) => problem.path)]
    .flatMap(([path, group]) => [
      `❌ ${path}`,
      ...group.map(({ message }) => `   ${message}`),
    ])
    .join('\n');

const readEntryFile = (
  contentType: ContentType,
  fileName: string,
  filePath: string,
): EntryFile => {
  const file = { contentType, fileName, path: filePath };
  const { schema, fileNameField } = contentRegistry[contentType];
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

const findProblems = (
  files: EntryFile[],
  directory: string,
): EntryProblem[] => {
  const emptyContentTypes = contentTypes
    .filter((contentType) =>
      files.every((file) => file.contentType !== contentType),
    )
    .map((contentType) => ({
      contentType,
      path: toRelativePath(path.join(directory, contentType)),
      message: 'There are no entries',
    }));

  const fileProblems = files.flatMap((file) => {
    const id = file.frontmatter['id'];
    const sameIdMessages = files
      .filter((other) => other !== file && id && other.frontmatter['id'] === id)
      .map((other) => `id: also used by ${toRelativePath(other.path)}`);

    return [...file.messages, ...sameIdMessages].map((message) => ({
      contentType: file.contentType,
      path: toRelativePath(file.path),
      message,
    }));
  });

  return [...emptyContentTypes, ...fileProblems];
};

export const createEntries = ({ directory, getHistory }: EntriesConfig) => {
  const fileNames = (contentType: ContentType) => {
    const contentTypeDirectory = path.join(directory, contentType);

    if (!fs.existsSync(contentTypeDirectory)) {
      return [];
    }

    return fs
      .readdirSync(contentTypeDirectory)
      .filter((name) => name.endsWith('.md'))
      .map((name) => path.basename(name, '.md'));
  };

  // Nothing is cached, so an edited file shows up the next time a page loads.
  const read = () => {
    const files = contentTypes.flatMap((contentType) =>
      fileNames(contentType).map((fileName) =>
        readEntryFile(
          contentType,
          fileName,
          path.join(directory, contentType, `${fileName}.md`),
        ),
      ),
    );

    return { files, problems: findProblems(files, directory) };
  };

  const toSummary = <T extends ContentType>(
    contentType: T,
    file: EntryFile,
  ) => {
    const { schema } = contentRegistry[contentType];
    const frontmatter = schema.parse(file.frontmatter) as Frontmatter<T>;

    return {
      ...frontmatter,
      ...getHistory(file.path),
      ...searchProviders[contentType].toSearchEntry(frontmatter),
      fileName: file.fileName,
      contentType,
    } as EntrySummary<T>;
  };

  return {
    fileNames,

    problems: () => read().problems,

    get: <T extends ContentType>(
      contentType: T,
      fileName: string,
    ): Entry<T> | undefined => {
      const { files, problems } = read();
      const file = files.find(
        (file) =>
          file.contentType === contentType && file.fileName === fileName,
      );

      if (!file) {
        return undefined;
      }

      const fileProblems = problems.filter(
        ({ path }) => path === toRelativePath(file.path),
      );

      if (fileProblems.length > 0) {
        throw new Error(`Invalid entry\n${formatProblems(fileProblems)}`);
      }

      return { ...toSummary(contentType, file), content: file.content };
    },

    // Newest first
    list: <T extends ContentType>(
      contentType: T,
      { skipInvalid = false } = {},
    ): EntrySummary<T>[] => {
      const { files, problems } = read();
      const ownProblems = problems.filter(
        (problem) => problem.contentType === contentType,
      );

      if (ownProblems.length > 0 && !skipInvalid) {
        throw new Error(`Invalid entries\n${formatProblems(ownProblems)}`);
      }

      const invalidPaths = new Set(ownProblems.map(({ path }) => path));

      return files
        .filter((file) => file.contentType === contentType)
        .filter((file) => !invalidPaths.has(toRelativePath(file.path)))
        .map((file) => toSummary(contentType, file))
        .toSorted(
          (a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
        );
    },
  };
};

export type Entries = ReturnType<typeof createEntries>;

export const entries = createEntries({
  directory: getContentsDirectory(),
  getHistory: getEntryHistory,
});
