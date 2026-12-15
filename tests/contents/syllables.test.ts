// @vitest-environment node

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { isChartSyllable } from '@/features/jyutping/lib/jyutpingChart';
import { getSyllableAudioUrl } from '@/features/jyutping/lib/syllableAudio';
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

  // words.hk's set covers every common chart syllable (all shown !== null);
  // only these rare (shown: null) ones have no clip. A new missing one fails
  // here so that we notice a missing or misnamed file.
  it('should have a recorded clip for every chart syllable, except a known few', () => {
    const missing = Object.keys(syllables)
      .filter(
        (syllable) =>
          isChartSyllable(syllable) &&
          !fs.existsSync(
            path.join(process.cwd(), 'public', getSyllableAudioUrl(syllable)),
          ),
      )
      .sort();

    expect(missing).toEqual([
      ...['bon2', 'gak1', 'gut4', 'gwak6', 'gwei1', 'gwi1', 'gwit1'],
      ...['hm1', 'hng1', 'hng6', 'jaau1', 'kwang1', 'lu3', 'nak1'],
      ...['nak6', 'neng2', 'noek6', 'poi2', 'teot1', 'wak6'],
    ]);
  });
});
