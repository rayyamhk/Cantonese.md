// @vitest-environment node

import fs from 'node:fs';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { serverOnlyModules } from './serverOnly.mjs';

describe('serverOnlyModules', () => {
  it('should list exactly the modules marked "// Server only"', () => {
    const marked = fs
      .globSync('src/**/*.{ts,tsx}')
      .filter((file) =>
        fs.readFileSync(file, 'utf8').startsWith('// Server only'),
      )
      .map((file) => file.replace(/^src\//, '@/').replace(/\.tsx?$/, ''));

    expect(marked.toSorted()).toEqual(serverOnlyModules.toSorted());
  });
});

const eslint = new ESLint();

// Whether the project's lint rules say that the file runs only on the server
const isRejected = async (code: string, filePath: string) => {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).some(({ message }) =>
    message.includes('only runs on the server'),
  );
};

const importEntries =
  "import { createIdiomEntries } from '@/features/idioms/lib/entries';\nexport const e = createIdiomEntries;\n";

describe('the lint rule on server-only modules', () => {
  it.each([
    'src/components/Probe.tsx',
    'src/hooks/useProbe.ts',
    'src/features/idioms/components/Probe.tsx',
    'src/lib/probe.ts',
  ])('should reject a server-only module in %s', async (filePath) => {
    expect(await isRejected(importEntries, filePath)).toBe(true);
  });

  it('should reject Node.js in what the browser runs', async () => {
    const code = "import fs from 'node:fs';\nexport const f = fs;\n";
    expect(
      await isRejected(code, 'src/features/idioms/components/Probe.tsx'),
    ).toBe(true);
  });

  it.each([
    'src/features/idioms/pages/IdiomPageStaticProps.ts',
    'src/pages/idioms/probe.tsx',
    'src/scripts/probe.ts',
    'src/features/idioms/components/Probe.test.tsx',
  ])('should allow a server-only module in %s', async (filePath) => {
    expect(await isRejected(importEntries, filePath)).toBe(false);
  });

  it('should allow taking only its types', async () => {
    const code =
      "import type { Entries } from '@/features/idioms/lib/entries';\nexport type E = Entries;\n";
    expect(
      await isRejected(code, 'src/features/idioms/components/Probe.tsx'),
    ).toBe(false);
  });
});
