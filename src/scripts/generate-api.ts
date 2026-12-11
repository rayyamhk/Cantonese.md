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
  acceptedReadings,
  type ReadingAddition,
  readingAdditions,
} from '@/features/jyutping/lib/acceptedReadings';
import { commonCharacters } from '@/features/jyutping/lib/commonCharacters';
import { dataAddresses } from '@/lib/addresses';

type Options = {
  entries?: IdiomEntries;
  outputDirectory?: string; // What the site serves, which holds the data files
  characterListPath?: string; // The character list of rime-cantonese
  additions?: ReadingAddition[]; // The site's readings that the list marks 罕見
  gradeListPath?: string; // Unihan's school grades of characters
  skipInvalid?: boolean;
};

// What a copied list builds, or undefined after reporting why the list can't
// be used
const readList = <Built>(
  listPath: string,
  name: string,
  build: (list: string) => Built,
): Built | undefined => {
  let list: string;
  try {
    list = fs.readFileSync(listPath, 'utf8');
  } catch {
    console.error(`❌ Cannot read the ${name} at ${listPath}`);
    return undefined;
  }

  try {
    return build(list);
  } catch (error) {
    console.error(`❌ ${listPath}\n   ${(error as Error).message}`);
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
  gradeListPath = path.join(process.cwd(), 'vendor/unihan/kGradeLevel.txt'),
  skipInvalid = false,
}: Options = {}) => {
  const problems = entries.problems();
  const historyProblem = entryHistory.findProblem();
  // Never skipped: the ladder can't run on part of either list
  const readings = readList(characterListPath, 'character list', (list) =>
    acceptedReadings(list, additions),
  );
  const common = readList(gradeListPath, 'grade list', commonCharacters);

  if (historyProblem) {
    console.error(`❌ ${historyProblem}`);
  }

  if (problems.length > 0) {
    console.error(formatProblems(problems));
  }

  if (
    !readings ||
    !common ||
    ((historyProblem || problems.length > 0) && !skipInvalid)
  ) {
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

  const commonAddress = dataAddresses.commonCharacters;
  fs.writeFileSync(
    path.join(outputDirectory, commonAddress),
    JSON.stringify(common),
    'utf8',
  );
  console.log(
    `✅ Generated common characters at public${commonAddress} (${[...common.join('')].length} characters)`,
  );

  return 0;
};

const entryPointPath = process.argv[1];

if (entryPointPath && import.meta.url === pathToFileURL(entryPointPath).href) {
  process.exitCode = main({
    skipInvalid: process.argv.includes('--skip-invalid'),
  });
}
