import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { contentTypes } from '@/configurations/registry';
import {
  entries as siteEntries,
  formatProblems,
  type Entries,
} from '@/lib/entries';

type Options = {
  entries?: Entries;
  outputDirectory?: string;
};

export const main = ({
  entries = siteEntries,
  outputDirectory = path.join(process.cwd(), 'public', 'api'),
}: Options = {}) => {
  const problems = entries.problems();

  if (problems.length > 0) {
    console.error(formatProblems(problems));
    return 1;
  }

  fs.mkdirSync(outputDirectory, { recursive: true });

  contentTypes.forEach((contentType) => {
    const outputPath = path.join(outputDirectory, `${contentType}.json`);
    const summaries = entries.list(contentType);

    fs.writeFileSync(outputPath, JSON.stringify(summaries), 'utf8');
    console.log(
      `✅ Generated ${contentType} API at public/api/${contentType}.json`,
    );
  });

  return 0;
};

const entryPointPath = process.argv[1];

if (entryPointPath && import.meta.url === pathToFileURL(entryPointPath).href) {
  process.exitCode = main();
}
