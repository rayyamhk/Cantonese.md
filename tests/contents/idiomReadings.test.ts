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
import { approvedReadings } from '@/features/jyutping/lib/approvedReadings';
import {
  describeUnknownReading,
  findUnknownReadings,
  findUnusedApprovals,
} from '@/features/jyutping/lib/readingCheck';
import {
  indexSyllables,
  type SyllableDictionary,
} from '@/features/jyutping/lib/syllables';

const approvalsPath = 'src/features/jyutping/lib/approvedReadings.ts';

const howToSettle = `
Look each reading up. If it is wrong, correct the entry.
If it is right, approve it in ${approvalsPath}.`;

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

  it('should have no reading that a source or a person has not confirmed', () => {
    const problems = texts.flatMap(({ file, field, text, jyutping }) =>
      findUnknownReadings(text, jyutping, sources, approvedReadings).map(
        (unknown) => ({
          path: file,
          message: `${field}: ${describeUnknownReading(unknown)}`,
        }),
      ),
    );
    const report = formatProblems(problems);
    expect(report && `${report}\n${howToSettle}`).toBe('');
  });

  // An invalid entry isn't read, so what it uses would look unused
  const hasInvalidEntry = idiomEntries.problems().length > 0;

  it.skipIf(hasInvalidEntry)('should use every approved reading', () => {
    const unused = findUnusedApprovals(texts, approvedReadings);
    expect(
      unused.map(
        ({ character, reading }) =>
          `No entry uses ${character} ${reading}. Take it out of ${approvalsPath}.`,
      ),
    ).toEqual([]);
  });
});
