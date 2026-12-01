import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { contentTypes } from '@/configurations/registry';
import {
  entries as siteEntries,
  formatProblems,
  type Entries,
} from '@/lib/entries';
import { entryHistory } from '@/lib/entryHistory';

type Options = {
  entries?: Entries;
  outputDirectory?: string;
  skipInvalid?: boolean;
};

export const main = ({
  entries = siteEntries,
  outputDirectory = path.join(process.cwd(), 'public', 'api'),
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

  fs.mkdirSync(outputDirectory, { recursive: true });

  contentTypes.forEach((contentType) => {
    const outputPath = path.join(outputDirectory, `${contentType}.json`);
    const summaries = entries.list(contentType, { skipInvalid });

    fs.writeFileSync(outputPath, JSON.stringify(summaries), 'utf8');
    console.log(
      `✅ Generated ${contentType} API at public/api/${contentType}.json`,
    );
  });

  return 0;
};

const entryPointPath = process.argv[1];

if (entryPointPath && import.meta.url === pathToFileURL(entryPointPath).href) {
  process.exitCode = main({
    skipInvalid: process.argv.includes('--skip-invalid'),
  });
}
