// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  joinParts,
  NUCLEI,
  splitFinal,
  splitSyllable,
  SYLLABIC_NASALS,
} from '@/features/jyutping/lib/syllableParts';
import type { SyllableDictionary } from '@/features/jyutping/lib/syllables';

describe('the syllable dictionary in public/api/syllables.json', () => {
  const syllables = JSON.parse(
    fs.readFileSync(
      path.join(process.cwd(), 'public/api/syllables.json'),
      'utf8',
    ),
  ) as SyllableDictionary;

  it('should list each shown character among the characters of its syllable', () => {
    const problems = Object.entries(syllables).flatMap(
      ([syllable, { shown, characters }]) => {
        const chars = [...characters];
        const issues: string[] = [];
        if (chars.length === 0) {
          issues.push(`${syllable}: empty characters`);
        }
        if (new Set(chars).size !== chars.length) {
          issues.push(`${syllable}: duplicate characters`);
        }
        if (shown !== null) {
          if ([...shown].length !== 1) {
            issues.push(`${syllable}: shown is not one character (${shown})`);
          } else if (!chars.includes(shown)) {
            issues.push(
              `${syllable}: shown character ${shown} is not in characters`,
            );
          }
        }
        return issues;
      },
    );

    expect(problems).toEqual([]);
  });

  it('should split every syllable into its parts and join them back unchanged', () => {
    const nuclei = new Set([
      ...NUCLEI.map(({ nucleus }) => nucleus),
      ...SYLLABIC_NASALS,
    ]);
    const problems = Object.keys(syllables).flatMap((syllable) => {
      const { initial, final, tone } = splitSyllable(syllable);
      const { nucleus, coda } = splitFinal(final);
      const joined = joinParts({ initial, final: nucleus + coda, tone });
      return joined === syllable && nuclei.has(nucleus)
        ? []
        : [`${syllable}: ${initial} ${nucleus} ${coda} ${tone}`];
    });

    expect(problems).toEqual([]);
  });
});
