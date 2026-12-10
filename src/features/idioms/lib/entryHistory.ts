// Server only

import { execFileSync } from 'node:child_process';
import path from 'node:path';

// The login of a GitHub account when it is known, otherwise the name of the author
export type Contributor = { login: string } | { name: string };

export type EntryHistory = {
  contributors: Contributor[]; // The most recent first
  createdAt: string;
  updatedAt: string;
};

type Change = {
  path: string;
  previousPath?: string; // Only for a renamed file
};

type Commit = {
  name: string;
  email: string;
  date: string;
  changes: Change[];
};

const COMMIT = 'commit';

const runGit = (directory: string, args: string[]) =>
  execFileSync('git', args, {
    cwd: directory,
    encoding: 'utf8',
    maxBuffer: Infinity,
    stdio: ['ignore', 'pipe', 'pipe'], // Keeps the messages of Git off the screen
  });

// Reads the whole repository rather than one folder, so that an entry keeps its
// history when its folder moves.
const readLog = (directory: string) =>
  runGit(directory, [
    // Keep the settings of whoever runs this from changing the output
    ...['-c', 'log.showSignature=false'],
    'log',
    '-z', // End every field with NUL, which names and paths cannot contain
    '--name-status',
    '--find-renames',
    '--break-rewrites', // Detects files that swap names, or a name that is reused
    '-l1000', // The most files to compare in one commit when detecting renames
    // The name and the email, both corrected by .mailmap, and the date
    `--format=${COMMIT}%x00%aN%x00%aE%x00%aI`,
  ]);

/**
 * Commits arrive newest first. Sample log, with a line break for each NUL:
 *
 * commit
 * Alice
 * alice@example.com
 * 2024-01-02T12:34:56+00:00
 *
 * M
 * src/contents/idioms/1.md
 * R100
 * src/contents/idioms/old-name.md
 * src/contents/idioms/new-name.md
 */
const parseLog = (log: string) => {
  const commits: Commit[] = [];
  const fields = log.split('\0').values();
  const next = () => fields.next().value ?? '';

  for (const field of fields) {
    // Git starts the changes of each commit on a new line
    const token = field.trim();

    if (token === COMMIT) {
      commits.push({
        name: next(),
        email: next(),
        date: next(),
        changes: [],
      });
    } else if (token.startsWith('R') || token.startsWith('C')) {
      // A rename, which Git calls a copy when another file now has the old name
      const previousPath = next();
      commits.at(-1)?.changes.push({ path: next(), previousPath });
    } else if (token.startsWith('D')) {
      next(); // Deleting a file is not a contribution to it
    } else if (token) {
      commits.at(-1)?.changes.push({ path: next() });
    }
  }

  return commits;
};

// The commits of each file, by its path today
const groupByFile = (commits: Commit[]) => {
  const groups = new Map<string, Commit[]>();

  // Maps a path, as it was at this point of the history, to the path of the same
  // file today. An undefined path belonged to another file that no longer exists.
  const currentPaths = new Map<string, string | undefined>();

  const getCurrentPath = (path: string) =>
    currentPaths.has(path) ? currentPaths.get(path) : path;

  commits.forEach((commit) => {
    const changes = commit.changes.map((change) => ({
      ...change,
      currentPath: getCurrentPath(change.path),
    }));

    changes.forEach(({ currentPath }) => {
      if (currentPath !== undefined) {
        groups.set(currentPath, [...(groups.get(currentPath) ?? []), commit]);
      }
    });

    // Older commits know the renamed files by their previous paths
    const renames = changes.filter(({ previousPath }) => previousPath);
    renames.forEach(({ path }) => currentPaths.set(path, undefined));
    renames.forEach(({ previousPath, currentPath }) =>
      currentPaths.set(previousPath!, currentPath),
    );
  });

  return groups;
};

// GitHub gives every account an address that contains its login. Nothing else in a
// commit identifies an account, since anyone can use any name.
const GITHUB_ADDRESS =
  /^(?:\d+\+)?(?<login>[a-z\d-]+)@users\.noreply\.github\.com$/i;

const getLogin = ({ email }: Commit) =>
  GITHUB_ADDRESS.exec(email)?.groups?.['login'];

const toContributors = (commits: Commit[]): Contributor[] => {
  const people = Map.groupBy(
    commits.filter(({ email }) => !email.includes('[bot]@')),
    (commit) => (getLogin(commit) ?? commit.email).toLowerCase(),
  );

  return [...people.values()].flatMap(([latestCommit]) => {
    const login = getLogin(latestCommit!);
    if (login) return { login };

    // Some people use their email as their name, which the site must not show
    const name = latestCommit!.name.replace(/(?<=\S)@\S+/g, '').trim();
    return name ? { name } : [];
  });
};

const toHistory = (commits: Commit[]): EntryHistory => ({
  contributors: toContributors(commits),
  createdAt: commits.at(-1)!.date,
  updatedAt: commits[0]!.date,
});

const load = (directory: string) => {
  try {
    const [isShallow, pathInsideRepository] = runGit(directory, [
      'rev-parse',
      '--is-shallow-repository',
      '--show-prefix',
    ]).split('\n');

    if (pathInsideRepository) {
      throw new Error('this folder is not the root of a Git repository');
    }

    return {
      commitsByFile: groupByFile(parseLog(readLog(directory))),
      problem:
        isShallow === 'true'
          ? 'The Git history is incomplete, so dates and contributors are wrong. Run `git fetch --unshallow`.'
          : undefined,
    };
  } catch (error) {
    // When the error comes from Git, the first line only repeats the command
    const lines = error instanceof Error ? error.message.split('\n') : [];

    return {
      commitsByFile: new Map<string, Commit[]>(),
      problem: `There is no Git history to take dates and contributors from (${lines[1] || lines[0]}). Use a clone of the repository.`,
    };
  }
};

// The directory is the root of a Git repository
export const createEntryHistory = (directory: string) => {
  let loaded: ReturnType<typeof load> | undefined;

  // Reads the Git history once, the first time it is needed
  const read = () => (loaded ??= load(directory));

  // Entries that are not committed yet share one time, so their order is stable
  const now = new Date().toISOString();

  return {
    get: (filePath: string): EntryHistory => {
      const { commitsByFile } = read();
      const commits = commitsByFile.get(path.relative(directory, filePath));

      return commits
        ? toHistory(commits)
        : { contributors: [], createdAt: now, updatedAt: now };
    },

    // Explains why the history cannot be trusted, if so
    findProblem: () => read().problem,
  };
};

export const entryHistory = createEntryHistory(process.cwd());
