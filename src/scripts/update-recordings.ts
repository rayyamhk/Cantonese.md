// Lists the recorded syllables in src/lib/recordedSyllables.json from the
// clips in public/assets/jyutping/, which Git ignores: they are hosted at
// cdn.cantonese.md, and only the list goes with the code. A person who has the
// clips runs `pnpm update:recordings` by hand and reviews the change. Nothing
// else, such as the build or CI, runs it.

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

type Options = {
  clipDirectory?: string;
  outputPath?: string;
};

const CLIP = /^([a-z]+)([1-6])\.mp3$/;

// The tones recorded for each spelling, such as { aa: '123456' }, sorted so
// that the file only changes where a clip comes or goes
export const listRecordings = (fileNames: string[]) => {
  const tones = new Map<string, string[]>();
  const unexpected: string[] = [];
  for (const fileName of fileNames) {
    if (fileName.startsWith('.')) {
      continue;
    }
    const match = CLIP.exec(fileName);
    if (!match) {
      unexpected.push(fileName);
      continue;
    }
    const [, letters, tone] = match as unknown as [string, string, string];
    tones.set(letters, [...(tones.get(letters) ?? []), tone]);
  }
  const recordings = Object.fromEntries(
    [...tones.keys()]
      .sort()
      .map((letters) => [letters, tones.get(letters)!.sort().join('')]),
  );
  return { recordings, unexpected };
};

export const main = ({
  clipDirectory = path.join(process.cwd(), 'public/assets/jyutping'),
  outputPath = path.join(process.cwd(), 'src/lib/recordedSyllables.json'),
}: Options = {}) => {
  if (!fs.existsSync(clipDirectory)) {
    console.error(
      `❌ No clips at ${clipDirectory}. Put the recordings there first.`,
    );
    return 1;
  }
  const { recordings, unexpected } = listRecordings(
    fs.readdirSync(clipDirectory),
  );
  if (unexpected.length > 0) {
    console.error(
      `❌ Not a clip of one syllable, such as aa3.mp3:\n${unexpected
        .map((fileName) => `  ${fileName}`)
        .join('\n')}`,
    );
    return 1;
  }

  fs.writeFileSync(
    outputPath,
    `${JSON.stringify(recordings, null, 2)}\n`,
    'utf8',
  );
  const count = Object.values(recordings).join('').length;
  console.log(`✅ Wrote ${count} recorded syllables to ${outputPath}.`);
  return 0;
};

const entryPointPath = process.argv[1];

if (entryPointPath && import.meta.url === pathToFileURL(entryPointPath).href) {
  process.exitCode = main();
}
