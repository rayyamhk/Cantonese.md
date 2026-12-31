// @vitest-environment node

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ESLint } from 'eslint';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { findFunctionFiles } from './functionImports.mjs';

describe('findFunctionFiles', () => {
  let root: string;

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'functions-'));
  });

  afterEach(() => {
    fs.rmSync(root, { recursive: true });
  });

  const write = (file: string, code: string) => {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), code);
  };

  it('should follow every import and re-export, however deep', () => {
    write('functions/api/a.ts', "export { a as b } from '../../src/a';");
    write(
      'src/a.ts',
      "import { b } from './b';\nimport './c';\nexport * from './folder';\nexport const a = () => [b, import('./d')];",
    );
    write('src/b.ts', "import { a } from './a';\nexport const b = () => a;");
    write('src/c.ts', '');
    write('src/d.tsx', '');
    write('src/folder/index.ts', '');
    write('src/unused.ts', "import './a';");

    expect(findFunctionFiles(root).toSorted()).toEqual([
      'functions/api/a.ts',
      'src/a.ts',
      'src/b.ts',
      'src/c.ts',
      'src/d.tsx',
      'src/folder/index.ts',
    ]);
  });

  it('should leave out what only gives a type, as it is not bundled', () => {
    write(
      'functions/a.ts',
      "import type { B } from '../src/b';\nexport type { C } from '../src/c';\nexport type A = B;",
    );
    write('src/b.ts', '');
    write('src/c.ts', '');

    expect(findFunctionFiles(root)).toEqual(['functions/a.ts']);
  });
});

const eslint = new ESLint();

// Whether the project's lint rules reject the code in what a Function uses
const isRejected = async (code: string, filePath: string) => {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).some(
    ({ ruleId }) => ruleId === 'local/function-imports',
  );
};

const importZod = "import { z } from 'zod';\nexport const a = z;\n";

describe('the lint rule on what a Function imports', () => {
  it.each([
    'functions/api/tally.ts',
    'functions/api/probe.ts',
    'src/lib/tally/answerTally.ts',
    'src/lib/tally/events.ts',
    'src/lib/hongKongDay.ts',
  ])('should reject a package in %s', async (filePath) => {
    expect(await isRejected(importZod, filePath)).toBe(true);
  });

  it.each([
    "import { a } from '@/lib/a';\nexport const b = a;\n",
    "import fs from 'node:fs';\nexport const a = fs;\n",
    "import 'zod';\n",
    "export { z } from 'zod';\n",
    "export * from 'zod';\n",
    "export const a = () => import('zod');\n",
    // Only `import type` leaves the import out of the bundle
    "import { type ZodType } from 'zod';\nexport type A = ZodType;\n",
  ])('should reject what is not a relative path: %s', async (code) => {
    expect(await isRejected(code, 'src/lib/hongKongDay.ts')).toBe(true);
  });

  it.each([
    "import { a } from './a';\nexport const b = a;\n",
    "export * from '../a';\n",
    "import type { ZodType } from 'zod';\nexport type A = ZodType;\n",
    "export type { ZodType } from 'zod';\n",
    'export const a = 1;\n',
  ])('should allow a relative path or a type: %s', async (code) => {
    expect(await isRejected(code, 'src/lib/hongKongDay.ts')).toBe(false);
  });

  // The browser's side and the tests are not bundled into the Function
  it.each([
    'src/lib/tally/tally.ts',
    'src/lib/tally/events.test.ts',
    'src/lib/keptValue.ts',
  ])('should allow a package in %s', async (filePath) => {
    expect(await isRejected(importZod, filePath)).toBe(false);
  });
});
