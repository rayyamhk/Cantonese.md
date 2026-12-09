import { fileURLToPath } from 'node:url';
import { includeIgnoreFile } from '@eslint/compat';
import { defineConfig } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import { importGroups } from './eslint/importGroups.mjs';
import { serverOnlyImports } from './eslint/serverOnly.mjs';

const gitignorePath = fileURLToPath(new URL('.gitignore', import.meta.url));

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  includeIgnoreFile(gitignorePath, 'Imported .gitignore patterns'),
  {
    plugins: { local: { rules: { 'import-groups': importGroups } } },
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
      ],
    },
  },
  {
    // What runs in the browser
    files: ['src/components/**', 'src/hooks/**'],
    rules: {
      '@typescript-eslint/no-restricted-imports': ['error', serverOnlyImports],
    },
  },
  {
    // Next.js pages may be function declarations
    files: ['src/pages/**'],
    rules: { 'func-style': 'off' },
  },
]);

export default eslintConfig;
