// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import ToJyutping from 'to-jyutping';
import { describe, expect, it } from 'vitest';
import { formatProblems } from '@/features/idioms/lib/entries';
import {
  getIdiomFilePath,
  idiomEntries,
} from '@/features/idioms/lib/idiomEntries';
import {
  describeUnknownReading,
  findUnknownReadings,
} from '@/features/jyutping/lib/readingCheck';
import {
  indexSyllables,
  type SyllableDictionary,
} from '@/features/jyutping/lib/syllables';

const howToSettle = `
Look each reading up. If it is wrong, correct the entry.
If it is right, add it to readingAdditions in src/features/jyutping/lib/acceptedReadings.ts and rerun pnpm update:readings.`;

describe("the idioms' 粵拼", () => {
  const { readings: acceptedReadings } = indexSyllables(
    JSON.parse(
      fs.readFileSync(
        path.join(process.cwd(), 'public/api/syllables.json'),
        'utf8',
      ),
    ) as SyllableDictionary,
  );
  const sources = { acceptedReadings, converter: ToJyutping };

  // Only valid idioms, as idioms.test.ts reports the others
  const texts = idiomEntries
    .list({ skipInvalid: true })
    .flatMap(({ fileName, term, termJyutping, answer, answerJyutping }) => {
      const file = path.relative(process.cwd(), getIdiomFilePath(fileName));
      return [
        { file, field: 'termJyutping', text: term, jyutping: termJyutping },
        {
          file,
          field: 'answerJyutping',
          text: answer,
          jyutping: answerJyutping,
        },
      ];
    });

  it('should have no reading that no source gives', () => {
    const problems = texts.flatMap(({ file, field, text, jyutping }) =>
      findUnknownReadings(text, jyutping, sources).map((unknown) => ({
        path: file,
        message: `${field}: ${describeUnknownReading(unknown)}`,
      })),
    );
    const report = formatProblems(problems);
    expect(report && `${report}\n${howToSettle}`).toBe('');
  });
});
