import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { getIdiomFilePath } from '@/features/idioms/lib/idiomEntries';
import { idiomTemplate } from '@/features/idioms/lib/idiomTemplate';

type TemplateObject = {
  id: string;
  [key: string]: string;
};

const ID_ALPHABET =
  'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

const createRandomId = (length = 12) => {
  const id = Array.from({ length }, () =>
    ID_ALPHABET.charAt(crypto.randomInt(0, ID_ALPHABET.length)),
  ).join('');

  return id;
};

export const toTemplate = (templateObject: TemplateObject) => {
  let template = '---\n';

  Object.entries({ ...templateObject, id: createRandomId() }).forEach(
    ([key, value]) => {
      const computedValue = !!value ? ` ${value}` : '';
      template += `${key}:${computedValue}\n`;
    },
  );
  template += '---\n\n';

  return template;
};

const toRelativePath = (absolutePath: string) =>
  path.relative(process.cwd(), absolutePath);

// Creates the file of a new idiom, named after its term
export const main = (term?: string, ...rest: string[]) => {
  if (rest.length > 0) {
    console.error(
      `Error: Give only the term of the idiom, not "${[term, ...rest].join(' ')}".`,
    );
    return 1;
  }

  if (!term) {
    console.error('Error: You must provide the term of the idiom.');
    console.error(
      `Example: pnpm run gen:content 賣魚佬沖涼, which will generate a new file at ${toRelativePath(getIdiomFilePath('賣魚佬沖涼'))}.`,
    );
    return 1;
  }

  const destinationPath = getIdiomFilePath(term);

  if (fs.existsSync(destinationPath)) {
    console.error(
      `Error: File "${term}.md" already exists at ${toRelativePath(destinationPath)}.`,
    );
    return 1;
  }

  const template = toTemplate(idiomTemplate);

  fs.mkdirSync(path.dirname(destinationPath), { recursive: true });
  fs.writeFileSync(destinationPath, template, 'utf8');

  console.log(`New idiom generated at ${toRelativePath(destinationPath)}.`);
  return 0;
};

const [, entryPointPath, ...args] = process.argv;

if (entryPointPath && import.meta.url === pathToFileURL(entryPointPath).href) {
  // Only run the script when it is executed directly
  process.exitCode = main(...args);
}
