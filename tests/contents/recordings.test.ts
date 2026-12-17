// @vitest-environment node

// 聽讀音 in 粵拼對照表 and 粵拼練習 is never disabled, unlike a ListenButton,
// so what they read must have a recording to play

import { describe, expect, it } from 'vitest';
import { idiomEntries } from '@/features/idioms/lib/idiomEntries';
import { FINAL_ROWS, INITIALS } from '@/features/jyutping/lib/jyutpingChart';
import { TONES } from '@/features/jyutping/lib/syllableParts';
import { lessons } from '@/features/jyutpingPractice/lib/warmUp';
import { isRecorded } from '@/lib/syllableAudio';

describe('the recordings', () => {
  it('should have every example of 粵拼對照表', () => {
    const examples = [
      ...TONES,
      ...INITIALS.map(({ example }) => example),
      ...FINAL_ROWS.flatMap(({ finals }) =>
        finals.map(({ example }) => example),
      ),
    ];

    expect(
      examples
        .filter(({ syllable }) => !isRecorded(syllable))
        .map(({ character, syllable }) => `${character} ${syllable}`),
    ).toEqual([]);
  });

  it('should have every surname of the warm-up', () => {
    const surnames = Object.values(lessons)
      .flat()
      .flatMap(({ surnames }) => surnames);

    expect(
      surnames
        .filter(({ syllable }) => !isRecorded(syllable))
        .map(({ character, syllable }) => `${character} ${syllable}`),
    ).toEqual([]);
  });

  // A syllable with no recording is a pause, but a phrase must say something
  it('should have a syllable of each term and answer', () => {
    const silent = idiomEntries
      .list({ skipInvalid: true })
      .flatMap(({ fileName, termJyutping, answerJyutping }) =>
        [termJyutping, answerJyutping]
          .filter((reading) => !reading.split(' ').some(isRecorded))
          .map((reading) => `${fileName}: ${reading}`),
      );

    expect(silent).toEqual([]);
  });
});
