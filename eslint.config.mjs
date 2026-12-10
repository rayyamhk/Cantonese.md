import { fileURLToPath } from 'node:url';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import { defineConfig } from 'eslint/config';
import { includeIgnoreFile } from '@eslint/compat';
import { importGroups } from './eslint/importGroups.mjs';
import { serverOnlyFiles, serverOnlyImports } from './eslint/serverOnly.mjs';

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
        // A page's address written out, rather than taken from @/shared/lib/addresses
        ...[
          "JSXAttribute[name.name='href'] > Literal",
          "JSXAttribute[name.name='href'] > JSXExpressionContainer > Literal",
          "JSXAttribute[name.name='href'] > JSXExpressionContainer > TemplateLiteral > TemplateElement:first-child",
          "CallExpression[callee.object.name='router'][callee.property.name=/^(push|replace)$/] > Literal",
          "CallExpression[callee.object.name='router'][callee.property.name=/^(push|replace)$/] > TemplateLiteral > TemplateElement:first-child",
        ].map((target) => ({
          // On the site, but not a file in public/assets
          selector: `${target}[value=/^\\/(?!assets\\/)/], ${target}[value.raw=/^\\/(?!assets\\/)/]`,
          message:
            'Take the address of a page from @/shared/lib/addresses, as docs/style-guide.md says.',
        })),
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
      'src/tests/**',
      'src/testing/**',
      'src/**/*.test.{ts,tsx}',
    ],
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
