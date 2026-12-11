import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  formatProblems,
  type IdiomEntries,
} from '@/features/idioms/lib/entries';
import { entryHistory } from '@/features/idioms/lib/entryHistory';
import { idiomEntries } from '@/features/idioms/lib/idiomEntries';
import {
  type AcceptedReadings,
  acceptedReadings,
  type ReadingAddition,
  readingAdditions,
} from '@/features/jyutping/lib/acceptedReadings';
import { dataAddresses } from '@/lib/addresses';

type Options = {
  entries?: IdiomEntries;
  outputDirectory?: string; // What the site serves, which holds the data files
  characterListPath?: string; // The character list of rime-cantonese
  additions?: ReadingAddition[]; // The site's readings that the list marks 罕見
  skipInvalid?: boolean;
};

// The readings that 粵拼字梯 accepts, or undefined after reporting why the
// character list can't be used
const readAcceptedReadings = (
  characterListPath: string,
  additions: ReadingAddition[],
): AcceptedReadings | undefined => {
  let list: string;
  try {
    list = fs.readFileSync(characterListPath, 'utf8');
  } catch {
    console.error(`❌ Cannot read the character list at ${characterListPath}`);
    return undefined;
  }

  try {
    return acceptedReadings(list, additions);
  } catch (error) {
    console.error(`❌ ${characterListPath}\n   ${(error as Error).message}`);
    return undefined;
  }
};

export const main = ({
  entries = idiomEntries,
  outputDirectory = path.join(process.cwd(), 'public'),
  characterListPath = path.join(
    process.cwd(),
    'vendor/rime-cantonese/char.csv',
  ),
  additions = readingAdditions,
  skipInvalid = false,
}: Options = {}) => {
  const problems = entries.problems();
  const historyProblem = entryHistory.findProblem();
  // Never skipped: the ladder can't run on part of the list
  const readings = readAcceptedReadings(characterListPath, additions);

  if (historyProblem) {
    console.error(`❌ ${historyProblem}`);
  }

  if (problems.length > 0) {
    console.error(formatProblems(problems));
  }

  if (!readings || ((historyProblem || problems.length > 0) && !skipInvalid)) {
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

  const readingsAddress = dataAddresses.acceptedReadings;
  fs.writeFileSync(
    path.join(outputDirectory, readingsAddress),
    JSON.stringify(readings),
    'utf8',
  );
  console.log(
    `✅ Generated accepted readings at public${readingsAddress} (${Object.keys(readings).length} characters)`,
  );

  return 0;
};

const entryPointPath = process.argv[1];

if (entryPointPath && import.meta.url === pathToFileURL(entryPointPath).href) {
  process.exitCode = main({
    skipInvalid: process.argv.includes('--skip-invalid'),
  });
}
