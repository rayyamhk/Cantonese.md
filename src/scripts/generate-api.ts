import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  formatProblems,
  type IdiomEntries,
} from '@/features/idioms/lib/entries';
import { entryHistory } from '@/features/idioms/lib/entryHistory';
import { idiomEntries } from '@/features/idioms/lib/idiomEntries';
import { dataAddresses } from '@/lib/addresses';

type Options = {
  entries?: IdiomEntries;
  outputDirectory?: string; // What the site serves, which holds the data files
  skipInvalid?: boolean;
};

export const main = ({
  entries = idiomEntries,
  outputDirectory = path.join(process.cwd(), 'public'),
  skipInvalid = false,
}: Options = {}) => {
  const problems = entries.problems();
  const historyProblem = entryHistory.findProblem();

  if (historyProblem) {
    console.error(`❌ ${historyProblem}`);
  }

  if (problems.length > 0) {
    console.error(formatProblems(problems));
  }

  if ((historyProblem || problems.length > 0) && !skipInvalid) {
    return 1;
  }

  if (problems.length > 0) {
    console.error('Continuing without the entries above.');
  }

  fs.mkdirSync(path.join(outputDirectory, dataAddresses.directory), {
    recursive: true,
  });

  const address = dataAddresses.idiomSummaries;
  fs.writeFileSync(
    path.join(outputDirectory, address),
    JSON.stringify(entries.list({ skipInvalid })),
    'utf8',
  );
  console.log(`✅ Generated idioms API at public${address}`);

  return 0;
};

const entryPointPath = process.argv[1];

if (entryPointPath && import.meta.url === pathToFileURL(entryPointPath).href) {
  process.exitCode = main({
    skipInvalid: process.argv.includes('--skip-invalid'),
  });
}
