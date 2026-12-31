import { fileURLToPath } from 'node:url';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import { defineConfig } from 'eslint/config';
import { includeIgnoreFile } from '@eslint/compat';
import { writtenOutAddresses } from './eslint/addresses.mjs';
import { folderImports } from './eslint/folderImports.mjs';
import {
  findFunctionFiles,
  functionImports,
} from './eslint/functionImports.mjs';
import { importGroups } from './eslint/importGroups.mjs';
import { serverOnlyFiles, serverOnlyImports } from './eslint/serverOnly.mjs';

const gitignorePath = fileURLToPath(new URL('.gitignore', import.meta.url));

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  includeIgnoreFile(gitignorePath, 'Imported .gitignore patterns'),
  {
    plugins: {
      local: {
        rules: {
          'import-groups': importGroups,
          'function-imports': functionImports,
        },
      },
    },
    rules: {
      'local/import-groups': 'error',
      'func-style': ['error', 'expression'],
      // Base UI announces such an element as a button, even when it is a link.
      // Tests cannot see it inside a closed menu, which Base UI does not render.
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "JSXAttribute[name.name='nativeButton'] > JSXExpressionContainer > Literal[value=false]",
          message:
            'A link that looks like a button is a ButtonLink, so that it is announced as a link.',
        },
        ...writtenOutAddresses,
      ],
    },
  },
  {
    // What runs in the browser: all of src but the server-only modules, the
    // pages, whose getStaticProps Next.js leaves out, the scripts and the tests
    files: ['src/**/*.{ts,tsx}'],
    ignores: [
      ...serverOnlyFiles,
      'src/pages/**',
      'src/scripts/**',
      'src/testing/**',
      'src/**/*.test.{ts,tsx}',
    ],
    rules: {
      '@typescript-eslint/no-restricted-imports': ['error', serverOnlyImports],
    },
  },
  ...folderImports,
  {
    // Also a new file in functions/, before it is saved
    files: ['functions/**', ...findFunctionFiles(import.meta.dirname)],
    rules: { 'local/function-imports': 'error' },
  },
  {
    // Next.js pages may be function declarations
    files: ['src/pages/**'],
    rules: { 'func-style': 'off' },
  },
]);

export default eslintConfig;
