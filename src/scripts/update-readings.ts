// Updates the readings that 粵拼Ladder accepts, checked in at
// public/api/accepted-readings.json, from the character list of
// rime-cantonese at one commit, and the site's own additions. A person runs
// it by hand, with `pnpm update:readings <commit>`, and reviews the change as
// a commit of its own. Nothing else, such as the build or CI, runs it.

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  type AcceptedReadings,
  acceptedReadings,
  type ReadingAddition,
  readingAdditions,
} from '@/features/jyutping/lib/acceptedReadings';
import { dataAddresses } from '@/lib/addresses';

type Options = {
  args?: string[]; // The commit of rime-cantonese-upstream to copy from
  outputPath?: string;
  additions?: ReadingAddition[]; // The site's readings that the list marks 罕見
};

const EXAMPLE_COMMIT = '4cb67a486312e5f0f13cc842433617104d75de87';

const getListUrl = (commit: string) =>
  `https://raw.githubusercontent.com/CanCLID/rime-cantonese-upstream/${commit}/char.csv`;

// The list, or why it could not be downloaded
const download = async (
  url: string,
): Promise<{ list: string } | { reason: string }> => {
  try {
    const response = await fetch(url);
    return response.ok
      ? { list: await response.text() }
      : { reason: `status ${response.status}` };
  } catch (error) {
    return { reason: (error as Error).message };
  }
};

// One character to a line, so that a change to one shows as a line of the diff
const format = (readings: AcceptedReadings) =>
  `{\n${Object.entries(readings)
    .map(
      ([character, own]) =>
        `  ${JSON.stringify(character)}: [${own.map((syllable) => JSON.stringify(syllable)).join(', ')}]`,
    )
    .join(',\n')}\n}\n`;

export const main = async ({
  args = process.argv.slice(2),
  outputPath = path.join('public', dataAddresses.acceptedReadings),
  additions = readingAdditions,
}: Options = {}) => {
  const [commit = ''] = args;
  // A full commit, so that README.md can link to the list it came from
  if (!/^[0-9a-f]{40}$/.test(commit)) {
    console.error(
      `❌ Give the full commit of rime-cantonese-upstream to copy from, such as ${EXAMPLE_COMMIT}`,
    );
    return 1;
  }

  const url = getListUrl(commit);
  const downloaded = await download(url);
  if (!('list' in downloaded)) {
    console.error(
      `❌ Cannot download the character list at ${url}: ${downloaded.reason}`,
    );
    return 1;
  }

  let readings: AcceptedReadings;
  try {
    readings = acceptedReadings(downloaded.list, additions);
  } catch (error) {
    console.error(`❌ ${url}\n   ${(error as Error).message}`);
    return 1;
  }

  fs.writeFileSync(outputPath, format(readings), 'utf8');
  console.log(
    `✅ Wrote the readings of ${Object.keys(readings).length} characters to ${outputPath}, from commit ${commit}. Name that commit in README.md.`,
  );
  return 0;
};

const entryPointPath = process.argv[1];

if (entryPointPath && import.meta.url === pathToFileURL(entryPointPath).href) {
  void main().then((exitCode) => {
    process.exitCode = exitCode;
  });
}
