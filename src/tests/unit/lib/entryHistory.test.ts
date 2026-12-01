// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEntryHistory } from '@/lib/entryHistory';
import { createTemporaryDirectory } from '@/tests/unit/mocks/entries';
import { createTestRepository } from '@/tests/unit/mocks/repository';

// Two texts that Git does not consider similar
const TEXT = '啞仔食黃蓮\n有苦自己知\n'.repeat(20);
const OTHER_TEXT = '阿茂整餅\n冇嗰樣整嗰樣\n'.repeat(20);

const A = 'src/contents/idioms/甲.md';
const B = 'src/contents/idioms/乙.md';
const C = 'src/contents/idioms/丙.md';

type Repository = ReturnType<typeof createTestRepository>;

const getHistory = ({ directory, getPath }: Repository, filePath: string) =>
  createEntryHistory(directory).get(getPath(filePath));

// Each commit of a test repository is a day after the previous one
const getDays = (repository: Repository, filePath: string) => {
  const { createdAt, updatedAt } = getHistory(repository, filePath);
  return [createdAt, updatedAt].map((date) => new Date(date).getUTCDate());
};

const getNames = (repository: Repository, filePath: string) =>
  getHistory(repository, filePath).contributors.map((contributor) =>
    'name' in contributor ? contributor.name : undefined,
  );

const createRepositoryWith = (...filePaths: string[]) => {
  const repository = createTestRepository();
  filePaths.forEach((filePath) => repository.write(filePath));
  repository.commit();
  return repository;
};

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('dates', () => {
  it('should be those of the first and the last commit', () => {
    const repository = createTestRepository();
    repository.write(A, '1');
    repository.commit({ date: '2026-01-01T08:00:00+08:00' });
    repository.write(A, '2');
    repository.commit({ date: '2026-02-01T08:00:00+08:00' });
    repository.write(A, '3');
    repository.commit({ date: '2026-03-01T08:00:00+08:00' });
    repository.write(B);
    repository.commit({ date: '2026-04-01T08:00:00+08:00' });

    expect(getHistory(repository, A)).toMatchObject({
      createdAt: '2026-01-01T08:00:00+08:00',
      updatedAt: '2026-03-01T08:00:00+08:00',
    });
  });

  it('should be the same for files of one commit', () => {
    const repository = createRepositoryWith(A, B);
    expect(getHistory(repository, A)).toEqual(getHistory(repository, B));
  });

  it('should be one shared time for files that are not committed yet', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-06-01') });
    const { directory, getPath, write } = createRepositoryWith(C);
    write(A);
    write(B);
    const history = createEntryHistory(directory);
    const first = history.get(getPath(A));
    vi.setSystemTime(new Date('2026-06-02'));

    expect(first).toMatchObject({
      createdAt: '2026-06-01T00:00:00.000Z',
      updatedAt: '2026-06-01T00:00:00.000Z',
    });
    expect(history.get(getPath(B))).toEqual(first);
  });

  it('should include the day a deleted file was first added', () => {
    const repository = createRepositoryWith(A);
    repository.remove(A);
    repository.commit();
    repository.write(A);
    repository.commit();

    expect(getDays(repository, A)).toEqual([1, 3]);
  });
});

describe('contributors', () => {
  it('should list each person once, the most recent first', () => {
    const repository = createTestRepository();
    ['Alice', 'Bob', 'Carol', 'Alice'].forEach((name, index) => {
      repository.write(A, String(index));
      repository.commit({ name });
    });

    expect(getNames(repository, A)).toEqual(['Alice', 'Carol', 'Bob']);
  });

  it('should keep names that could be mistaken for something else in the log', () => {
    const repository = createTestRepository();
    ['A|B', 'commit', 'R100', 'M'].forEach((name, index) => {
      repository.write(A, String(index));
      repository.commit({ name });
    });

    expect(getNames(repository, A)).toEqual(['M', 'R100', 'commit', 'A|B']);
  });

  it('should leave out whoever only deleted the file', () => {
    const repository = createRepositoryWith(A);
    repository.remove(A);
    repository.commit({ name: 'Bob' });
    repository.write(A);
    repository.commit({ name: 'Carol' });

    expect(getNames(repository, A)).toEqual(['Carol', 'Alice']);
  });

  it('should be empty for a file that is not committed yet', () => {
    const repository = createRepositoryWith(B);
    repository.write(A);

    expect(getHistory(repository, A).contributors).toEqual([]);
  });
});

describe('identity', () => {
  const getContributors = (...people: { name?: string; email?: string }[]) => {
    const repository = createTestRepository();
    people.forEach((person, index) => {
      repository.write(A, String(index));
      repository.commit(person);
    });
    return getHistory(repository, A).contributors;
  };

  const GITHUB = 'users.noreply.github.com';

  it.each([
    ['with an id', `12345+alice@${GITHUB}`, 'alice'],
    ['without an id', `old-account@${GITHUB}`, 'old-account'],
    ['in capital letters', `12345+ALICE@${GITHUB}`, 'ALICE'],
    ['in mixed case', `12345+Alice@Users.NoReply.GitHub.com`, 'Alice'],
  ])('should be the login of a GitHub address %s', (_, email, login) => {
    expect(getContributors({ name: 'Chan Tai Man', email })).toEqual([
      { login },
    ]);
  });

  it.each([
    'alice@example.com',
    `alice@${GITHUB}.example.com`,
    `12345+alice@not-${GITHUB}`,
    `alice@example.com+12345+alice@${GITHUB}`,
    'noreply@github.com',
  ])('should be the name for the address %s', (email) => {
    expect(getContributors({ name: 'Alice', email })).toEqual([
      { name: 'Alice' },
    ]);
  });

  it.each([
    [`49699333+dependabot[bot]@${GITHUB}`],
    [`github-actions[bot]@${GITHUB}`],
  ])('should leave out the bot %s', (email) => {
    expect(getContributors({ name: 'Bot', email })).toEqual([]);
  });

  it.each([
    ['alice@example.com', 'alice'],
    ['Alice alice@example.com', 'Alice alice'],
    ['@alice', '@alice'],
    ['Alice @ Home', 'Alice @ Home'],
  ])('should not show the email in the name "%s"', (name, expected) => {
    expect(getContributors({ name, email: 'a@example.com' })).toEqual([
      { name: expected },
    ]);
  });

  it('should count commits with the same login as one person', () => {
    expect(
      getContributors(
        { name: 'Old Name', email: `alice@${GITHUB}` },
        { name: 'Alice', email: `12345+Alice@${GITHUB}` },
      ),
    ).toEqual([{ login: 'Alice' }]);
  });

  it('should count commits with the same email as one person, by the latest name', () => {
    expect(
      getContributors(
        { name: 'Old Name', email: 'alice@example.com' },
        { name: 'Alice', email: 'Alice@example.com' },
      ),
    ).toEqual([{ name: 'Alice' }]);
  });

  it('should keep people with the same name apart', () => {
    expect(
      getContributors(
        { name: 'Alice', email: 'alice@example.com' },
        { name: 'Alice', email: 'other@example.com' },
      ),
    ).toEqual([{ name: 'Alice' }, { name: 'Alice' }]);
  });

  it.each([
    [
      'to a login',
      `Alice <12345+alice@${GITHUB}> <alice@example.com>`,
      { login: 'alice' },
    ],
    ['to another name', '小明 <alice@example.com>', { name: '小明' }],
  ])('should be corrected %s by .mailmap', (_, line, contributor) => {
    const repository = createRepositoryWith(A);
    repository.write('.mailmap', line);

    expect(getHistory(repository, A).contributors).toEqual([contributor]);
  });

  it('should be merged by .mailmap', () => {
    const repository = createRepositoryWith(A);
    repository.write(A, TEXT);
    repository.commit({ email: `12345+alice@${GITHUB}` });
    expect(getHistory(repository, A).contributors).toHaveLength(2);

    repository.write(
      '.mailmap',
      `Alice <12345+alice@${GITHUB}> <Alice@example.com>`,
    );

    expect(getHistory(repository, A).contributors).toEqual([
      { login: 'alice' },
    ]);
  });
});

describe('renames', () => {
  it('should keep the history of a renamed file', () => {
    const repository = createRepositoryWith(A);
    repository.move(A, B);
    repository.commit({ name: 'Bob' });

    expect(getDays(repository, B)).toEqual([1, 2]);
    expect(getNames(repository, B)).toEqual(['Bob', 'Alice']);
  });

  it('should keep it when the file is edited in the same commit', () => {
    const repository = createTestRepository();
    repository.write(A, TEXT);
    repository.commit();
    repository.move(A, B);
    repository.write(B, `${TEXT}新嘅一行`);
    repository.commit();

    expect(getDays(repository, B)).toEqual([1, 2]);
  });

  it('should keep it through several renames', () => {
    const repository = createRepositoryWith(A);
    repository.move(A, B);
    repository.commit();
    repository.move(B, C);
    repository.commit();

    expect(getDays(repository, C)).toEqual([1, 3]);
  });

  it('should keep it when the file gets its first name back', () => {
    const repository = createRepositoryWith(A);
    repository.move(A, B);
    repository.commit();
    repository.move(B, A);
    repository.commit();

    expect(getDays(repository, A)).toEqual([1, 3]);
  });

  it('should keep it when the whole folder moves', () => {
    const repository = createRepositoryWith('content/甲.md', 'content/乙.md');
    repository.move('content', 'entries');
    repository.commit();

    expect(getDays(repository, 'entries/甲.md')).toEqual([1, 2]);
    expect(getDays(repository, 'entries/乙.md')).toEqual([1, 2]);
  });

  it('should give a new file with a previous name its own history', () => {
    const repository = createRepositoryWith(A);
    repository.move(A, B);
    repository.commit();
    repository.write(A, OTHER_TEXT);
    repository.commit({ name: 'Bob' });

    expect(getDays(repository, B)).toEqual([1, 2]);
    expect(getDays(repository, A)).toEqual([3, 3]);
    expect(getNames(repository, A)).toEqual(['Bob']);
  });

  it('should do so when the name is reused in the same commit', () => {
    const repository = createTestRepository();
    repository.write(A, TEXT);
    repository.commit();
    repository.move(A, B);
    repository.write(A, OTHER_TEXT);
    repository.commit();

    expect(getDays(repository, B)).toEqual([1, 2]);
    expect(getDays(repository, A)).toEqual([2, 2]);
  });

  it('should do so when both names are reused in the same commit', () => {
    const repository = createTestRepository();
    repository.write(A, TEXT);
    repository.commit();
    repository.write(B, OTHER_TEXT);
    repository.commit();
    repository.move(B, C);
    repository.move(A, B);
    repository.write(A, '全新嘅內容');
    repository.commit();

    expect(getDays(repository, A)).toEqual([3, 3]);
    expect(getDays(repository, B)).toEqual([1, 3]);
    expect(getDays(repository, C)).toEqual([2, 3]);
  });

  it('should ignore a deleted file that used to have the new name', () => {
    const repository = createTestRepository();
    repository.write(B, OTHER_TEXT);
    repository.commit({ name: 'Bob' });
    repository.remove(B);
    repository.commit({ name: 'Bob' });
    repository.write(A, TEXT);
    repository.commit();
    repository.move(A, B);
    repository.commit();

    expect(getDays(repository, B)).toEqual([3, 4]);
    expect(getNames(repository, B)).toEqual(['Alice']);
  });

  it('should keep both histories when two files swap names', () => {
    const repository = createTestRepository();
    repository.write(A, TEXT);
    repository.commit({ name: 'Alice' });
    repository.write(B, OTHER_TEXT);
    repository.commit({ name: 'Bob' });
    repository.write(A, OTHER_TEXT);
    repository.write(B, TEXT);
    repository.commit({ name: 'Carol' });

    expect(getDays(repository, A)).toEqual([2, 3]);
    expect(getDays(repository, B)).toEqual([1, 3]);
    expect(getNames(repository, A)).toEqual(['Carol', 'Bob']);
    expect(getNames(repository, B)).toEqual(['Carol', 'Alice']);
  });
});

describe('reading', () => {
  it.each([
    ['diff.renames', 'false'],
    ['diff.renameLimit', '1'],
    ['core.quotePath', 'true'],
    ['color.ui', 'always'],
  ])('should not depend on the Git setting %s', (name, value) => {
    const repository = createTestRepository();
    repository.write(A, TEXT);
    repository.write(B, OTHER_TEXT);
    repository.commit();
    repository.move(A, C);
    repository.write(C, `${TEXT}新嘅一行`);
    repository.move(B, 'src/contents/idioms/丁.md');
    repository.write('src/contents/idioms/丁.md', `${OTHER_TEXT}新嘅一行`);
    repository.commit();
    const expected = getHistory(repository, C);
    repository.git('config', name, value);

    expect(expected.createdAt).not.toBe(expected.updatedAt);
    expect(getHistory(repository, C)).toEqual(expected);
  });

  it('should not depend on it when commits are signed', () => {
    const { directory, getPath, git, write } = createRepositoryWith(A);
    const commit = git('cat-file', 'commit', 'HEAD');
    const signature = 'gpgsig -----BEGIN PGP SIGNATURE-----\n \n abc\n';
    write('.git/signed', commit.replace('\n\n', `\n${signature}\n`));
    const id = git('hash-object', '-t', 'commit', '-w', '.git/signed').trim();
    git('update-ref', 'HEAD', id);
    const expected = createEntryHistory(directory).get(getPath(A));

    // Verifies nothing, but prints a line like GPG does
    write('.git/gpg', '#!/bin/sh\necho "gpg: checked" >&2\n');
    fs.chmodSync(getPath('.git/gpg'), 0o755);
    git('config', 'gpg.program', getPath('.git/gpg'));
    git('config', 'log.showSignature', 'true');

    expect(git('log')).toContain('gpg: checked');
    expect(expected.contributors).toHaveLength(1);
    expect(createEntryHistory(directory).get(getPath(A))).toEqual(expected);
  });

  it('should accept a commit without changes', () => {
    const repository = createRepositoryWith(A);
    repository.commit();

    expect(getDays(repository, A)).toEqual([1, 1]);
  });

  it('should happen once', () => {
    const { commit, directory, getPath, write } = createRepositoryWith(A);
    const history = createEntryHistory(directory);
    const first = history.get(getPath(A));
    write(A, TEXT);
    commit();

    expect(history.get(getPath(A))).toEqual(first);
  });
});

describe('findProblem', () => {
  const findProblem = (directory: string) =>
    createEntryHistory(directory).findProblem();

  it('should find none in a full clone', () => {
    const { directory } = createRepositoryWith(A);
    expect(findProblem(directory)).toBeUndefined();
  });

  it('should find none when there are uncommitted changes', () => {
    const { directory, write } = createRepositoryWith(A);
    write(A, TEXT);
    write(B);

    expect(findProblem(directory)).toBeUndefined();
  });

  it('should report a shallow clone', () => {
    const { commit, directory, git, write } = createRepositoryWith(A);
    write(A, TEXT);
    commit();
    const clone = path.join(createTemporaryDirectory(), 'clone');
    git('clone', '--quiet', '--depth=1', pathToFileURL(directory).href, clone);

    expect(findProblem(clone)).toContain('git fetch --unshallow');
  });

  it('should report a folder without Git', () => {
    const { directory, remove } = createRepositoryWith(A);
    remove('.git');

    expect(findProblem(directory)).toContain('not a git repository');
  });

  it('should report a folder inside another repository', () => {
    const { getPath } = createRepositoryWith(A);

    expect(findProblem(getPath('src'))).toContain(
      'this folder is not the root of a Git repository',
    );
  });

  it('should report a repository without commits', () => {
    const { directory } = createTestRepository();
    expect(findProblem(directory)).toContain('does not have any commits yet');
  });

  it('should treat every file as uncommitted without Git', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-06-01') });
    const repository = createRepositoryWith(A);
    repository.remove('.git');

    expect(getHistory(repository, A)).toEqual({
      contributors: [],
      createdAt: '2026-06-01T00:00:00.000Z',
      updatedAt: '2026-06-01T00:00:00.000Z',
    });
  });
});
