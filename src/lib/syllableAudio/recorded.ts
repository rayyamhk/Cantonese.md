import recordedSyllables from '../recordedSyllables.json';

// The tones recorded for each spelling, listed from the clips at cdn.cantonese.md
const recordedTones: Readonly<Record<string, string>> = recordedSyllables;

// Whether a syllable has a clip. Not every chart syllable has one, such as
// bon2, and some outside the syllable dictionary do.
export const isRecorded = (syllable: string): boolean => {
  const [, letters = '', tone = ''] = /^([a-z]+)([1-6])$/.exec(syllable) ?? [];
  return (
    Object.hasOwn(recordedTones, letters) &&
    recordedTones[letters]!.includes(tone)
  );
};
