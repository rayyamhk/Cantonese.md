// @vitest-environment node

import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint();

// Whether the project's lint rules reject the import as one across folders
const isRejected = async (filePath: string, from: string) => {
  const [result] = await eslint.lintText(
    `import { x } from '${from}';\nvoid x;\n`,
    { filePath },
  );
  return (result?.messages ?? []).some(
    ({ ruleId }) => ruleId === 'no-restricted-imports',
  );
};

describe('the lint rules on importing across folders', () => {
  it.each([
    ['src/components/Probe.tsx', '@/features/search/components/SearchBar'],
    ['src/components/ui/Probe.tsx', '@/features/theme/lib/theme'],
    ['src/components/Probe.test.tsx', '@/features/idioms/lib/idiomSchema'],
    ['src/lib/probe.ts', '@/features/idioms/lib/idiomSchema'],
    ['src/lib/probe.ts', '../features/idioms/lib/idiomSchema'],
  ])('should reject a feature imported by %s: %s', async (filePath, from) => {
    expect(await isRejected(filePath, from)).toBe(true);
  });

  it('should reject the types of a feature too', async () => {
    const [result] = await eslint.lintText(
      "import type { Idiom } from '@/features/idioms/lib/idiomSchema';\nexport type X = Idiom;\n",
      { filePath: 'src/lib/probe.ts' },
    );
    expect(result?.messages.map(({ ruleId }) => ruleId)).toContain(
      'no-restricted-imports',
    );
  });

  it.each([
    ['src/features/idioms/lib/probe.ts', '@/testing/test-utils'],
    ['src/pages/probe.tsx', '../testing/mocks/idioms'],
    ['src/components/Probe.tsx', '@/testing/test-utils'],
    ['src/lib/probe.ts', '@/testing/mocks/fetch'],
    ['src/scripts/probe.ts', '@/testing/test-utils'],
  ])(
    'should reject the test helpers imported by %s: %s',
    async (filePath, from) => {
      expect(await isRejected(filePath, from)).toBe(true);
    },
  );

  it.each([
    ['src/features/idioms/lib/probe.ts', '@/scripts/generate-content'],
    ['src/features/idioms/lib/probe.test.ts', '@/scripts/generate-content'],
    ['src/pages/probe.tsx', '../scripts/serve'],
    ['src/lib/probe.test.ts', '@/scripts/serve'],
    ['src/testing/probe.ts', '@/scripts/serve'],
  ])('should reject a script imported by %s: %s', async (filePath, from) => {
    expect(await isRejected(filePath, from)).toBe(true);
  });

  it.each([
    ['src/features/jyutping/lib/probe.ts', '@/features/games/lib/dailyGame'],
    ['src/features/jyutping/lib/probe.ts', '@/features/jyutdle/lib/probe'],
    [
      'src/features/jyutping/lib/probe.ts',
      '../../../features/idioms/lib/idiomSchema',
    ],
    [
      'src/features/jyutping/lib/probe.test.ts',
      '@/features/jyutpingLadder/lib/probe',
    ],
    [
      'src/features/games/lib/probe.ts',
      '@/features/jyutpingPractice/lib/probe',
    ],
    [
      'src/features/games/lib/probe.test.ts',
      '@/features/idioms/lib/idiomSchema',
    ],
    [
      'src/features/jyutpingPractice/lib/probe.ts',
      '@/features/jyutdle/lib/probe',
    ],
    [
      'src/features/jyutpingConverter/lib/probe.ts',
      '@/features/jyutpingLadder/lib/probe',
    ],
    [
      'src/features/jyutpingLadder/lib/probe.test.ts',
      '@/features/jyutpingPractice/lib/probe',
    ],
    [
      'src/features/jyutdle/lib/probe.ts',
      '@/features/jyutpingConverter/lib/probe',
    ],
    ['src/features/jyutping/lib/probe.ts', '../../games/lib/dailyGame'],
    ['src/features/jyutping/probe.ts', '../idioms/lib/idiomSchema'],
    ['src/features/games/lib/probe.test.ts', '../../jyutdle/lib/probe'],
    [
      'src/features/jyutdle/components/Jyutdle/probe.tsx',
      '../../../jyutpingLadder/lib/probe',
    ],
  ])(
    'should reject the import in the jyutping family by %s: %s',
    async (filePath, from) => {
      expect(await isRejected(filePath, from)).toBe(true);
    },
  );

  // A later rule replaces the patterns of an earlier one for the same files
  it.each([
    'src/features/jyutping/lib/probe.ts',
    'src/features/games/lib/probe.ts',
    'src/features/jyutdle/lib/probe.ts',
  ])('should keep the other folder rules in %s', async (filePath) => {
    expect(await isRejected(filePath, '@/testing/test-utils')).toBe(true);
    expect(await isRejected(filePath, '@/scripts/serve')).toBe(true);
  });

  it.each([
    'src/features/jyutping/lib/probe.test.ts',
    'src/features/games/lib/probe.test.ts',
    'src/features/jyutdle/lib/probe.test.ts',
  ])(
    'should keep the tests of %s free to use the test helpers',
    async (filePath) => {
      expect(await isRejected(filePath, '@/testing/test-utils')).toBe(false);
      expect(await isRejected(filePath, '@/scripts/serve')).toBe(true);
    },
  );

  // It must not replace the server-only rule, which restricts imports too
  it.each(['src/components/Probe.tsx', 'src/features/idioms/lib/probe.ts'])(
    'should keep the server-only rule in %s',
    async (filePath) => {
      const [result] = await eslint.lintText(
        "import fs from 'node:fs';\nexport const x = fs;\n",
        { filePath },
      );
      expect(result?.messages.map(({ ruleId }) => ruleId)).toContain(
        '@typescript-eslint/no-restricted-imports',
      );
    },
  );

  it.each([
    ['src/components/Probe.tsx', '@/lib/utils'],
    ['src/components/Probe.tsx', '@/components/ui/Button'],
    ['src/lib/probe.ts', './utils'],
    ['src/features/games/lib/probe.ts', '@/features/jyutping/lib/syllables'],
    ['src/features/idioms/lib/probe.ts', '@/features/games/lib/round'],
    ['src/features/search/lib/probe.ts', '@/features/idioms/lib/idiomSchema'],
    ['src/pages/probe.tsx', '@/features/home/pages/HomePage'],
    ['src/features/idioms/lib/probe.test.ts', '@/testing/test-utils'],
    ['src/components/Probe.test.tsx', '@/testing/test-utils'],
    ['src/lib/probe.test.ts', '@/testing/mocks/fetch'],
    ['src/testing/mocks/probe.ts', '@/testing/mocks/idioms'],
    ['src/scripts/probe.test.ts', '@/testing/test-utils'],
    ['src/scripts/probe.ts', '@/scripts/serve'],
    ['src/scripts/probe.ts', '@/features/idioms/lib/idiomTemplate'],
    ['src/features/jyutping/lib/probe.ts', '@/features/jyutping/lib/syllables'],
    ['src/features/games/lib/probe.ts', '@/features/jyutping/lib/syllables'],
    ['src/features/games/lib/probe.ts', '@/features/games/lib/round'],
    ['src/features/jyutdle/lib/probe.ts', '@/features/jyutping/lib/syllables'],
    ['src/features/jyutdle/lib/probe.ts', '@/features/games/lib/round'],
    ['src/features/jyutdle/lib/probe.ts', '@/features/jyutdle/lib/schedule'],
    ['src/features/jyutdle/lib/probe.ts', '@/features/idioms/lib/idiomSchema'],
    ['src/features/jyutpingLadder/lib/probe.ts', '@/features/games/lib/round'],
    ['src/features/jyutpingPractice/lib/probe.test.ts', '@/testing/test-utils'],
    ['src/features/idioms/lib/probe.ts', '@/features/jyutping/lib/syllables'],
    ['src/features/idioms/lib/probe.ts', '@/features/jyutdle/lib/probe'],
    ['src/features/jyutdle/lib/probe.ts', '../../games/lib/round'],
    ['src/features/jyutdle/lib/probe.ts', '../../idioms/lib/idiomSchema'],
    ['src/features/jyutping/lib/probe.ts', '../components/Probe'],
    ['src/features/jyutping/lib/probe.ts', '../../jyutping/lib/syllables'],
  ])('should allow %s to import %s', async (filePath, from) => {
    expect(await isRejected(filePath, from)).toBe(false);
  });
});
