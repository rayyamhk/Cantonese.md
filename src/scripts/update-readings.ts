// Updates the syllable dictionary checked in at public/api/syllables.json from
// the character list of rime-cantonese at one commit, the site's own additions,
// and each syllable's `shown` character already in the checked-in dictionary.
// A person edits `shown`, then runs `pnpm update:readings <commit>` by hand
// and reviews the change. Nothing else, such as the build or CI, runs it.

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  type AcceptedReadings,
  acceptedReadings,
  type AdditionWarning,
  excludedSyllables,
  excludeSyllables,
  type MergedReading,
  mergeShownReadings,
  type ReadingAddition,
  readingAdditions,
} from '@/features/jyutping/lib/acceptedReadings';
import {
  buildSyllableDictionary,
  type ShownCharacters,
  type SyllableDictionary,
} from '@/features/jyutping/lib/syllables';
import { dataAddresses } from '@/lib/addresses';

type Options = {
  args?: string[]; // The commit of rime-cantonese-upstream to copy from
  outputPath?: string; // Path to syllables.json (read for `shown`, written back)
  additions?: ReadingAddition[]; // The site's own readings added to the list
  excluded?: ReadonlySet<string>; // Syllables the site leaves out
};

const EXAMPLE_COMMIT = '4cb67a486312e5f0f13cc842433617104d75de87';
const SYLLABLE = /^[a-z]+[1-6]$/;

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

// Reads each syllable's `shown` character from the checked-in dictionary.
// Throws a clear message if the file is missing, unreadable, or has an invalid
// syllable key or `shown` value.
const readShownCharacters = (filePath: string): ShownCharacters => {
  if (!fs.existsSync(filePath)) {
    throw new Error(`The syllable dictionary is missing: ${filePath}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    throw new Error(
      `Cannot read the syllable dictionary at ${filePath}: ${(error as Error).message}`,
    );
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(
      `Cannot read the syllable dictionary at ${filePath}: expected a JSON object`,
    );
  }

  const shownCharacters: ShownCharacters = {};
  for (const [syllable, entry] of Object.entries(parsed)) {
    if (!SYLLABLE.test(syllable)) {
      throw new Error(
        `The syllable dictionary has a key that is not a syllable: ${syllable}`,
      );
    }
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new Error(
        `The syllable dictionary entry for ${syllable} cannot be read`,
      );
    }
    const { shown } = entry as { shown?: unknown };
    if (
      shown !== null &&
      (typeof shown !== 'string' || [...shown].length !== 1)
    ) {
      throw new Error(
        `The syllable dictionary has an invalid shown character for ${syllable}: ${JSON.stringify(shown)}`,
      );
    }
    shownCharacters[syllable] = shown;
  }

  return shownCharacters;
};

// One syllable to a line, so that a change to one shows as one line of the diff
const formatSyllables = (dictionary: SyllableDictionary) =>
  `{\n${Object.entries(dictionary)
    .map(
      ([syllable, { shown, characters }]) =>
        `  ${JSON.stringify(syllable)}: { "shown": ${JSON.stringify(shown)}, "characters": ${JSON.stringify(characters)} }`,
    )
    .join(',\n')}\n}\n`;

export const main = async ({
  args = process.argv.slice(2),
  outputPath = path.join('public', dataAddresses.syllables),
  additions = readingAdditions,
  excluded = excludedSyllables,
}: Options = {}) => {
  const [commit = ''] = args;
  // A full commit, so that README.md can link to the list it came from
  if (!/^[0-9a-f]{40}$/.test(commit)) {
    console.error(
      `❌ Give the full commit of rime-cantonese-upstream to copy from, such as ${EXAMPLE_COMMIT}`,
    );
    return 1;
  }

  let shownCharacters: ShownCharacters;
  try {
    shownCharacters = readShownCharacters(outputPath);
  } catch (error) {
    console.error(`❌ ${(error as Error).message}`);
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
  let additionWarnings: AdditionWarning[];
  try {
    ({ readings: listed, warnings: additionWarnings } = acceptedReadings(
      downloaded.list,
      additions,
    ));
  } catch (error) {
    console.error(`❌ ${url}\n   ${(error as Error).message}`);
    return 1;
  }

  let mergedReadings: AcceptedReadings;
  let merged: MergedReading[];
  try {
    ({ readings: mergedReadings, merged } = mergeShownReadings(
      downloaded.list,
      listed,
      shownCharacters,
    ));
  } catch (error) {
    console.error(`❌ ${(error as Error).message}`);
    return 1;
  }

  const readings = excludeSyllables(mergedReadings, excluded);
  const keptMerged = merged.filter(({ reading }) => !excluded.has(reading));
  const keptWarnings = additionWarnings.filter(
    ({ reading }) => !excluded.has(reading),
  );
  // The list's own readings are left out silently. An addition or a shown
  // character for one is named, as it may be a typo or a forgotten entry.
  const leftOut = [
    ...additions
      .filter(({ reading }) => excluded.has(reading))
      .map(
        ({ character, reading }) => `  ${character} ${reading} (an addition)`,
      ),
    ...Object.entries(shownCharacters)
      .filter(
        (entry): entry is [string, string] =>
          entry[1] !== null && excluded.has(entry[0]),
      )
      .map(
        ([reading, character]) =>
          `  ${character} ${reading} (a shown character)`,
      ),
  ];
  const syllables = buildSyllableDictionary(readings, shownCharacters);

  fs.writeFileSync(outputPath, formatSyllables(syllables), 'utf8');
  console.log(
    `✅ Wrote ${Object.keys(syllables).length} syllables (${Object.keys(readings).length} characters) to ${outputPath}, from commit ${commit}. Name that commit in README.md.`,
  );
  if (keptWarnings.length > 0) {
    console.log(
      `⚠️ Additions not marked 罕見 in the list. Check each for typos:\n${keptWarnings
        .map(
          ({ character, reading, reason }) =>
            `  ${character} ${reading} (${reason})`,
        )
        .join('\n')}`,
    );
  }
  if (keptMerged.length > 0) {
    console.log(
      `Merged from shown characters in syllables.json, as the list does not accept them. Check each for typos:\n${keptMerged
        .map(
          ({ character, reading, reason }) =>
            `  ${character} ${reading} (${reason})`,
        )
        .join('\n')}`,
    );
  }
  if (leftOut.length > 0) {
    console.log(
      `⚠️ Left out, as excludedSyllables names their syllables. Check each is meant to go:\n${leftOut.join('\n')}`,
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
