// Server only

import path from 'node:path';
import { createEntries } from '@/features/entries/entries';
import { entryHistory } from '@/features/entries/entryHistory';
import { IdiomFrontmatterSchema } from './idiomSchema';

const getIdiomsDirectory = () =>
  path.join(process.cwd(), 'src', 'contents', 'idioms');

// Where the Markdown file of an idiom is, or would be
export const getIdiomFilePath = (fileName: string) =>
  path.join(getIdiomsDirectory(), `${fileName}.md`);

export const idiomEntries = createEntries({
  directory: getIdiomsDirectory(),
  schema: IdiomFrontmatterSchema,
  fileNameField: 'term',
  getHistory: entryHistory.get,
});
