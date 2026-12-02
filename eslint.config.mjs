import { fileURLToPath } from 'node:url';
import { includeIgnoreFile } from '@eslint/compat';
import { defineConfig } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const gitignorePath = fileURLToPath(new URL('.gitignore', import.meta.url));

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  includeIgnoreFile(gitignorePath, 'Imported .gitignore patterns'),
  {
    rules: {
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
]);

export default eslintConfig;
