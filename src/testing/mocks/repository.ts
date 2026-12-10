import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { vi } from 'vitest';
import { createTemporaryDirectory } from './idiomEntries';

type CommitOptions = {
  name?: string;
  email?: string;
  date?: string;
};

// Creates a real Git repository that ignores the settings of whoever runs the test
export const createTestRepository = () => {
  const directory = createTemporaryDirectory();
  let commitCount = 0;

  // Inside a Git hook, these would point Git at the repository of this project
  Object.keys(process.env)
    .filter((name) => name.startsWith('GIT_'))
    .forEach((name) => vi.stubEnv(name, undefined));
  vi.stubEnv('GIT_CONFIG_GLOBAL', '/dev/null');
  vi.stubEnv('GIT_CONFIG_SYSTEM', '/dev/null');
  vi.stubEnv('GIT_CEILING_DIRECTORIES', path.dirname(directory));
  vi.stubEnv('GIT_COMMITTER_DATE', '2026-12-31T00:00:00Z'); // Not the author date

  const git = (...args: string[]) =>
    execFileSync('git', args, { cwd: directory, encoding: 'utf8' });

  const getPath = (filePath: string) => path.join(directory, filePath);

  git('init', '--quiet');
  git('config', 'user.name', 'Committer');
  git('config', 'user.email', 'committer@example.com');

  return {
    directory,
    git,
    getPath,

    write: (filePath: string, text = filePath) => {
      fs.mkdirSync(path.dirname(getPath(filePath)), { recursive: true });
      fs.writeFileSync(getPath(filePath), text, 'utf8');
    },

    move: (from: string, to: string) =>
      fs.renameSync(getPath(from), getPath(to)),

    remove: (filePath: string) =>
      fs.rmSync(getPath(filePath), { recursive: true }),

    // Commits every change. Each commit is a day after the previous one by default.
    commit: ({
      name = 'Alice',
      email = `${name}@example.com`,
      date,
    }: CommitOptions = {}) => {
      commitCount += 1;
      const time =
        date ?? `2026-01-${String(commitCount).padStart(2, '0')}T00:00:00Z`;

      git('add', '--all');
      git(
        'commit',
        '--quiet',
        '--allow-empty',
        '--message=Test',
        `--author=${name} <${email}>`,
        `--date=${time}`,
      );
    },
  };
};
