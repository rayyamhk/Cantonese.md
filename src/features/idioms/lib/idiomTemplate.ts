// Server only

import crypto from 'node:crypto';
import type { IdiomFrontmatter } from './idiomSchema';

// The frontmatter of a new idiom, for `pnpm gen:content` to fill in an id
export const idiomTemplate: IdiomFrontmatter = {
  id: '',
  term: '',
  termJyutping: '',
  answer: '',
  answerJyutping: '',
  explanation: '',
};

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

// The text of a new idiom's file: the frontmatter, with a random id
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
