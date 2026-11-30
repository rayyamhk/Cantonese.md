// Server only

import path, { basename } from 'node:path';
import fs from 'node:fs';
import matter from 'gray-matter';
import type { ContentType } from './registry';
import type { EntrySummary } from './types';

// ========== Markdown File Handling ==========

export const getContentTypeDirectory = (contentType: ContentType) =>
  path.join(process.cwd(), 'src', 'contents', contentType);

export const getContentFileNames = (contentType: ContentType) => {
  const directory = getContentTypeDirectory(contentType);

  if (!fs.existsSync(directory)) {
    throw new Error(
      `Content directory for type "${contentType}" not found at "${directory}"`,
    );
  }

  return fs
    .readdirSync(directory)
    .filter((name) => name.endsWith('.md'))
    .map((name) => basename(name, '.md'));
};

export const getContentFilePath = (
  contentType: ContentType,
  fileName: string,
) => path.join(getContentTypeDirectory(contentType), `${fileName}.md`);

export const readContentFile = (contentType: ContentType, fileName: string) => {
  const path = getContentFilePath(contentType, fileName);

  if (!fs.existsSync(path)) {
    throw new Error(
      `Content file not found for type "${contentType}" and file name "${fileName}" at "${path}"`,
    );
  }

  const fileContents = fs.readFileSync(path, 'utf8');
  const { data: frontmatter, content } = matter(fileContents);

  return {
    frontmatter,
    content,
  };
};

// ========== API File Handling ==========

export const getEntrySummariesDirectory = () =>
  path.join(process.cwd(), 'public', 'api');

export const getEntrySummariesFilePath = (contentType: ContentType) =>
  path.join(getEntrySummariesDirectory(), `${contentType}.json`);

export const getEntrySummaries = <T extends ContentType>(contentType: T) => {
  const filePath = getEntrySummariesFilePath(contentType);
  const fileContents = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(fileContents) as EntrySummary<T>[];
};

// ========== Full Content Aggregation ==========

export const getEntry = (contentType: ContentType, fileName: string) => {
  const summaries = getEntrySummaries(contentType);
  const summary = summaries.find((summary) => summary.fileName === fileName);

  if (!summary) {
    throw new Error(
      `Summary for "${fileName}" not found in generated API file for "${contentType}"`,
    );
  }

  const { content } = readContentFile(contentType, fileName);

  return {
    ...summary,
    content,
  };
};
