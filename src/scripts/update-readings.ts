// Updates the readings that 粵拼Ladder and 粵拼Wordle accept, checked in at
// public/api/accepted-readings.json, from the character list of
// rime-cantonese at one commit, the site's own additions, and the characters
// that the table of syllables shows. A person runs it by hand, with
// `pnpm update:readings <commit>`, and reviews the change. Nothing else, such
// as the build or CI, runs it.

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  type AcceptedReadings,
  acceptedReadings,
  type MergedReading,
  mergeShownReadings,
  type ReadingAddition,
  readingAdditions,
} from '@/features/jyutping/lib/acceptedReadings';
import { ladderSyllables } from '@/features/jyutping/lib/ladderSyllables';
import {
  buildSyllableDictionary,
  type SyllableDictionary,
} from '@/features/jyutping/lib/syllables';
import { dataAddresses } from '@/lib/addresses';

type Options = {
  args?: string[]; // The commit of rime-cantonese-upstream to copy from
  outputPath?: string;
  syllablesPath?: string;
  additions?: ReadingAddition[]; // The site's readings that the list marks 罕見
  table?: Record<string, string | null>; // Each syllable's shown character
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

// One syllable to a line, so that a change to one shows as a line of the diff
const formatSyllables = (dictionary: SyllableDictionary) =>
  `{\n${Object.entries(dictionary)
    .map(
      ([syllable, { shown, characters }]) =>
        `  ${JSON.stringify(syllable)}: { "shown": ${JSON.stringify(shown)}, "characters": ${JSON.stringify(characters)} }`,
    )
    .join(',\n')}\n}\n`;

export const main = async ({
  args = process.argv.slice(2),
  outputPath = path.join('public', dataAddresses.acceptedReadings),
  syllablesPath = path.join(
    path.dirname(outputPath),
    path.basename(dataAddresses.syllables),
  ),
  additions = readingAdditions,
  table = ladderSyllables,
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

  let listed: AcceptedReadings;
  try {
    listed = acceptedReadings(downloaded.list, additions);
  } catch (error) {
    console.error(`❌ ${url}\n   ${(error as Error).message}`);
    return 1;
  }

  let readings: AcceptedReadings;
  let merged: MergedReading[];
  try {
    ({ readings, merged } = mergeShownReadings(downloaded.list, listed, table));
  } catch (error) {
    console.error(`❌ ${(error as Error).message}`);
    return 1;
  }

  const syllables = buildSyllableDictionary(readings, table);

  fs.writeFileSync(outputPath, format(readings), 'utf8');
  fs.writeFileSync(syllablesPath, formatSyllables(syllables), 'utf8');
  console.log(
    `✅ Wrote the readings of ${Object.keys(readings).length} characters to ${outputPath}, from commit ${commit}. Name that commit in README.md.`,
  );
  console.log(
    `✅ Wrote ${Object.keys(syllables).length} syllables to ${syllablesPath}.`,
  );
  if (merged.length > 0) {
    console.log(
      `Merged from ladderSyllables.ts, as the list does not accept them. Check each for typos:\n${merged
        .map(
          ({ character, reading, reason }) =>
            `  ${character} ${reading} (${reason})`,
        )
        .join('\n')}`,
    );
  }
  return 0;
};

const entryPointPath = process.argv[1];

if (entryPointPath && import.meta.url === pathToFileURL(entryPointPath).href) {
  void main().then((exitCode) => {
    process.exitCode = exitCode;
  });
}
