// Server only

import { execFileSync } from 'node:child_process';
import path from 'node:path';
import type { GitMetadata } from '@/configurations/types';

const fallbackGitMetadata = (): GitMetadata => {
  const today = new Date().toISOString();
  return {
    contributors: ['Development'],
    createdAt: today,
    updatedAt: today,
  };
};

const getBatchedGitMetadata = (): Map<string, GitMetadata> => {
  const result = new Map<string, GitMetadata>();

  try {
    const output = execFileSync(
      'git',
      [
        '-c',
        'core.quotePath=false',
        'log',
        '--format=COMMIT_START|%aN|%aI',
        '--name-only',
        '--',
        'src/contents/',
      ],
      { cwd: process.cwd(), encoding: 'utf8' },
    );

    /**
     * Sample output format:
     *
     * COMMIT_START|Alice|2024-01-02T12:34:56+00:00
     *
     * src/contents/test1.md
     * src/contents/test2.md
     * COMMIT_START|Bob|2024-01-01T12:34:56+00:00
     *
     * src/contents/test1.md
     */

    let currentAuthor = '';
    let currentTimestamp = '';

    // Commits arrive newest-first: first seen date = updatedAt, last = createdAt
    const lines = output.split('\n').map((line) => line.trim());
    for (const line of lines) {
      if (line.startsWith('COMMIT_START|')) {
        const parts = line.split('|');
        currentAuthor = parts[1] ?? '';
        currentTimestamp = parts[2] ?? '';
      } else if (!!line && !!currentAuthor && !!currentTimestamp) {
        const existing = result.get(line);
        if (existing) {
          existing.createdAt = currentTimestamp;
          if (!existing.contributors.includes(currentAuthor)) {
            existing.contributors.push(currentAuthor);
          }
        } else {
          result.set(line, {
            contributors: [currentAuthor],
            createdAt: currentTimestamp,
            updatedAt: currentTimestamp,
          });
        }
      }
    }
  } catch (error) {
    throw new Error('Unable to retrieve batched git metadata', {
      cause: error,
    });
  }

  return result;
};

let gitMetadataMap: Map<string, GitMetadata> | undefined;

// Reads the Git history once per process
export const getEntryHistory = (filePath: string): GitMetadata => {
  gitMetadataMap ??= getBatchedGitMetadata();
  const relativePath = path.relative(process.cwd(), filePath);
  return gitMetadataMap.get(relativePath) ?? fallbackGitMetadata();
};
