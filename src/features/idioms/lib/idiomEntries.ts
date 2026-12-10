// Server only

import path from 'node:path';
import { createIdiomEntries } from './entries';
import { entryHistory } from './entryHistory';

const getIdiomsDirectory = () =>
  path.join(process.cwd(), 'src', 'contents', 'idioms');

// Where the Markdown file of an idiom is, or would be
export const getIdiomFilePath = (fileName: string) =>
  path.join(getIdiomsDirectory(), `${fileName}.md`);

export const idiomEntries = createIdiomEntries({
  directory: getIdiomsDirectory(),
  getHistory: entryHistory.get,
});
